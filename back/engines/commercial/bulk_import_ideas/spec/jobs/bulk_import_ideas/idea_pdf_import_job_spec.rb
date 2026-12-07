# frozen_string_literal: true

require 'rails_helper'

RSpec.describe BulkImportIdeas::IdeaPdfImportJob do
  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:admin) { create(:admin) }
  let(:files) { create_list(:idea_import_file, 3, project: project) }

  let(:file_parser) { instance_double(BulkImportIdeas::Parsers::IdeaPdfFileParser) }
  let(:import_service) { instance_double(BulkImportIdeas::Importers::IdeaImporter, imported_users: []) }
  let(:max_retry_count) { Que::Job.maximum_retry_count }

  before do
    create(:idea_status, code: 'proposed')
    allow(BulkImportIdeas::Parsers::IdeaPdfFileParser).to receive(:new).and_return(file_parser)
    allow(BulkImportIdeas::Importers::IdeaImporter).to receive(:new).and_return(import_service)
  end

  describe '#run' do
    context 'when all files succeed' do
      before do
        allow(file_parser).to receive(:parse_rows).and_return([{ title_multiloc: { en: 'Test' } }])
        allow(import_service).to receive(:import).and_return([create(:idea, project: project)])
      end

      it 'imports all files and tracks progress' do
        job = described_class.new
        tracker = create_tracker(job, files.count)
        allow(job).to receive_messages(tracked?: true, tracker: tracker, que_job: instance_double(QueJob, data: {}))

        job.run(files, admin, 'en', phase, false, 1)

        expect(file_parser).to have_received(:parse_rows).exactly(3).times
        expect(import_service).to have_received(:import).exactly(3).times
      end
    end

    context 'when a file has already been imported' do
      it 'skips that file' do
        idea = create(:idea, project: project)
        create(:idea_import, idea: idea, file: files[0])

        allow(file_parser).to receive(:parse_rows).and_return([])
        allow(import_service).to receive(:import).and_return([])

        job = described_class.new
        job.run(files, admin, 'en', phase, false, 1)

        expect(file_parser).to have_received(:parse_rows).exactly(2).times
        expect(file_parser).not_to have_received(:parse_rows).with(files[0])
      end
    end

    context 'when a retryable error occurs' do
      let(:retryable_error_class) { described_class::RETRYABLE_ERRORS.first }

      before do
        allow(file_parser).to receive(:parse_rows)
          .and_raise(retryable_error_class.new(nil, 'retryable'))
      end

      it 'raises the error so Que can retry' do
        job = described_class.new

        expect { job.run(files, admin, 'en', phase, false, 1) }
          .to raise_error(retryable_error_class)
      end
    end

    context 'when a permanent error occurs' do
      it 'raises the error' do
        allow(file_parser).to receive(:parse_rows)
          .and_raise(BulkImportIdeas::Error.new('bulk_import_idea_not_valid', value: 'bad'))

        job = described_class.new

        expect { job.run(files, admin, 'en', phase, false, 1) }
          .to raise_error(BulkImportIdeas::Error)
      end
    end

    context 'when some files succeed before a retryable error' do
      it 'imports succeeded files and raises on the failing one' do
        retryable_error_class = described_class::RETRYABLE_ERRORS.first
        call_count = 0
        allow(file_parser).to receive(:parse_rows) do
          call_count += 1
          raise retryable_error_class.new(nil, 'retryable') if call_count == 3

          [{ title_multiloc: { en: 'Test' } }]
        end
        allow(import_service).to receive(:import).and_return([create(:idea, project: project)])

        job = described_class.new
        expect { job.run(files, admin, 'en', phase, false, 1) }
          .to raise_error(retryable_error_class)

        expect(import_service).to have_received(:import).exactly(2).times
      end
    end

    context 'when nothing can be extracted from one of the files', :active_job_que_adapter do
      let(:phase) { create(:native_survey_phase, with_permissions: true) }
      let(:project) { phase.project }

      before do
        allow(BulkImportIdeas::Parsers::IdeaPdfFileParser).to receive(:new).and_call_original
        allow(BulkImportIdeas::Importers::IdeaImporter).to receive(:new).and_call_original

        custom_form = create(:custom_form, participation_context: phase)
        create(:custom_field_page, resource: custom_form)
        create(:custom_field_text, resource: custom_form)
        create(:custom_field_form_end_page, resource: custom_form)

        allow_any_instance_of(BulkImportIdeas::Parsers::Pdf::LLMFormParser)
          .to receive(:parse) do |_llm_parser, file_uploader|
            file_uploader.model == files[1] ? nil : { 'question_1' => 'More benches' }
          end
      end

      it 'imports the other files and counts that file as an error' do
        job = BulkImportIdeas::IdeaImportJob.with_tracking.perform_later(files, admin, 'en', phase, false, 'pdf')
        work_job(job.provider_job_id)
        work_job(QueJob.by_args({ job_class: described_class.name }).sole.id)

        expect(BulkImportIdeas::IdeaImport.pluck(:file_id)).to contain_exactly(files[0].id, files[2].id)
        expect(Jobs::Tracker.sole).to have_attributes(progress: 3, total: 3, error_count: 1)
        expect(Jobs::Tracker.sole).to be_completed
      end

      context 'with the report of the empty forms' do
        where(:file_count, :pages_per_form, :empty_indexes, :forms) do
          [
            [3, 2, [1], '2 (3-4)'],
            [3, 1, [1], '2 (2)'],
            [3, 2, [0, 2], '1 (1-2), 3 (5-6)'],
            [7, 2, [6], '7 (13-14)'],
            [1, 4, [0], '1 (1-4)']
          ]
        end

        with_them do
          let(:files) { create_list(:idea_import_file, file_count, project: project, num_pages: pages_per_form) }

          it 'names the number and pages of each empty form' do
            allow_any_instance_of(BulkImportIdeas::Parsers::Pdf::LLMFormParser)
              .to receive(:parse) do |_llm_parser, file_uploader|
                file_uploader.model.in?(files.values_at(*empty_indexes)) ? nil : { 'question_1' => 'More benches' }
              end

            run_import

            expect(Jobs::Tracker.sole.job_errors)
              .to eq [{ error: 'bulk_import_pdf_forms_not_read', value: forms, row: nil }]
            expect(Jobs::Tracker.sole).to have_attributes(
              progress: file_count, total: file_count, error_count: empty_indexes.size
            )
            expect(Jobs::Tracker.sole).to be_completed
          end
        end
      end

      it 'reports the error by the time the tracker is completed' do
        errors_at_completion = nil
        allow_any_instance_of(Jobs::Tracker).to receive(:complete!).and_wrap_original do |complete, *args|
          errors_at_completion ||= complete.receiver.job_errors
          complete.call(*args)
        end

        run_import

        expect(errors_at_completion).to eq [{ error: 'bulk_import_pdf_forms_not_read', value: '2 (2)', row: nil }]
      end

      it 'still runs the success side effects for the imported forms' do
        sidefx = instance_double(BulkImportIdeas::SideFxBulkImportService, after_success: nil, after_failure: nil)
        allow(BulkImportIdeas::SideFxBulkImportService).to receive(:new).and_return(sidefx)

        run_import

        expect(sidefx).to have_received(:after_success)
          .with(admin, phase, 'idea', 'pdf', satisfy { |ideas| ideas.size == 2 }, [])
      end

      it 'reports no error when every form has answers' do
        allow_any_instance_of(BulkImportIdeas::Parsers::Pdf::LLMFormParser)
          .to receive(:parse).and_return({ 'question_1' => 'More benches' })

        run_import

        expect(Jobs::Tracker.sole).to have_attributes(progress: 3, total: 3, error_count: 0, job_errors: [])
        expect(Jobs::Tracker.sole).to be_completed
      end

      context 'with the ways a response can be empty' do
        not_found = BulkImportIdeas::Parsers::Pdf::FormSyncSchemaBuilder::NOT_FOUND

        where(:response) do
          [
            [{}],
            [{ 'question_1' => not_found }],
            [{ 'question_1' => '' }],
            [{ 'unknown_key' => 'More benches' }]
          ]
        end

        with_them do
          it 'counts the file as an error' do
            allow_any_instance_of(BulkImportIdeas::Parsers::Pdf::LLMFormParser)
              .to receive(:parse).and_return(response)

            run_import

            expect(BulkImportIdeas::IdeaImport.count).to eq 0
            expect(Jobs::Tracker.sole).to have_attributes(progress: 3, total: 3, error_count: 3)
            expect(Jobs::Tracker.sole).to be_completed
          end
        end
      end

      context 'when a later file in the batch fails' do
        let(:parsed_files) { [] }

        before do
          failures = [error]
          allow_any_instance_of(BulkImportIdeas::Parsers::Pdf::LLMFormParser)
            .to receive(:parse) do |_llm_parser, file_uploader|
              parsed_files << file_uploader.model
              next nil if file_uploader.model == files[1]
              raise failures.pop if file_uploader.model == files[2] && failures.any?

              { 'question_1' => 'More benches' }
            end
        end

        context 'with a retryable error' do
          let(:error) { RubyLLM::ServerError.new(nil, 'retryable') }

          it 'counts the empty file only once across the retry' do
            child_job_id = run_import.sole

            expect(Jobs::Tracker.sole).to have_attributes(progress: 1, error_count: 0)

            work_job(child_job_id)

            expect(Jobs::Tracker.sole).to have_attributes(progress: 3, total: 3, error_count: 1)
            expect(Jobs::Tracker.sole).to be_completed
            expect(Jobs::Tracker.sole.job_errors)
              .to eq [{ error: 'bulk_import_pdf_forms_not_read', value: '2 (2)', row: nil }]
          end

          it 'does not parse the empty file again on the retry' do
            work_job(run_import.sole)

            expect(parsed_files.count(files[1])).to eq 1
          end

          it 'still names the empty file when the retries run out' do
            allow(described_class).to receive(:max_retry_count).and_return(0)

            run_import

            expect(Jobs::Tracker.sole).to have_attributes(progress: 3, total: 3, error_count: 2)
            expect(Jobs::Tracker.sole.job_errors).to eq [
              { error: 'uncaught_error' },
              { error: 'bulk_import_pdf_forms_not_read', value: '2 (2)', row: nil }
            ]
          end
        end

        context 'with a permanent error' do
          let(:error) { BulkImportIdeas::Error.new('bulk_import_idea_not_valid', value: 'bad') }

          it 'counts each file without an input once' do
            run_import

            expect(Jobs::Tracker.sole).to have_attributes(progress: 3, total: 3, error_count: 2)
            expect(Jobs::Tracker.sole).to be_completed
          end

          it 'reports the error and names the empty file' do
            run_import

            expect(Jobs::Tracker.sole.job_errors).to eq [
              { error: 'bulk_import_idea_not_valid', value: 'bad', row: nil },
              { error: 'bulk_import_pdf_forms_not_read', value: '2 (2)', row: nil }
            ]
          end
        end
      end
    end
  end

  describe '#handle_error' do
    let(:job) { described_class.perform_later(files, admin, 'en', phase, false, 1) }

    before do
      allow(job).to receive(:maximum_retry_count).and_return(max_retry_count)
    end

    it 'expires the job for permanent errors' do
      expect(job).to receive(:expire)
      job.send(:handle_error, BulkImportIdeas::Error.new('bulk_import_idea_not_valid', value: 'bad'))
    end

    it 'delegates retryable errors to super' do
      allow(job).to receive_messages(error_count: 1)
      allow(job).to receive(:retry_in_default_interval)
      expect(job).not_to receive(:expire)

      described_class::RETRYABLE_ERRORS.each do |error_class|
        job.send(:handle_error, error_class.new(nil, 'retryable'))
      end
    end
  end

  describe '#expire', :active_job_que_adapter do
    let(:job) { described_class.with_tracking.perform_later(files, admin, 'en', phase, false, 1) }
    let(:sidefx) { instance_double(BulkImportIdeas::SideFxBulkImportService, after_failure: nil) }

    before do
      allow(BulkImportIdeas::SideFxBulkImportService).to receive(:new).and_return(sidefx)
      allow(job).to receive(:last_error).and_return('boom')
    end

    it 'calls after_failure and marks the tracker as completed' do
      job.send(:expire)

      expect(sidefx).to have_received(:after_failure).with(admin, phase, 'idea', 'pdf', 'boom')
      expect(job.tracker).to be_completed
    end
  end

  private

  # Returns the ids of the child jobs, one per batch.
  def run_import
    job = BulkImportIdeas::IdeaImportJob.with_tracking.perform_later(files, admin, 'en', phase, false, 'pdf')
    work_job(job.provider_job_id)
    QueJob.by_args({ job_class: described_class.name }).order(:id).ids.each { |id| work_job(id) }
  end

  # Runs a queued job as a Que worker does, so that its error handling applies too.
  def work_job(que_job_id)
    attrs = Que.execute('SELECT * FROM public.que_jobs WHERE id = $1::bigint', [que_job_id]).first
    ActiveJob::QueueAdapters::QueAdapter::JobWrapper.new(attrs).tap(&:_run)
  end

  def create_tracker(_job, total)
    Jobs::Tracker.create!(
      root_job_id: 0,
      root_job_type: described_class.name,
      total: total,
      owner: admin,
      context: phase,
      project_id: phase.project_id
    )
  end
end
