# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Export::Pdf::InputResponsesJob do
  subject(:enqueue_job) do
    described_class
      .with_tracking(owner: owner)
      .perform_later(phase, cover: cover, redacted_field_keys: [], locale: 'en')
  end

  let(:owner) { create(:admin) }
  let(:phase) { create(:native_survey_phase) }
  let(:cover) do
    { include: false, title: '', subtitle: '', date: '', prepared_by: '', notes: '' }
  end

  let!(:inputs) do
    create(:idea_status_proposed)
    create_list(:native_survey_response, 2, project: phase.project, creation_phase: phase)
  end

  describe '#perform_later with tracking', :active_job_que_adapter do
    it 'creates a tracker on the phase with a unit per input plus one for the render' do
      job = nil
      expect { job = enqueue_job }
        .to change(QueJob, :count).by(1)
        .and change(Jobs::Tracker, :count).by(1)

      expect(job.tracker).to have_attributes(
        root_job_type: 'Export::Pdf::InputResponsesJob',
        context: phase,
        project_id: phase.project_id,
        owner_id: owner.id,
        total: 3, # 2 inputs + 1 reserved for the Gotenberg render
        progress: 0
      )
    end
  end

  describe '#perform', :active_job_que_adapter do
    # A new file per render, as Gotenberg returns: the job deletes each one
    # once used.
    def fake_pdf
      Tempfile.new(['gotenberg', '.pdf']).tap do |file|
        file.write('%PDF-1.4 fake')
        file.rewind
      end
    end

    let(:split) { false }

    before do
      allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf) { fake_pdf }
      allow_any_instance_of(Export::Pdf::InputResponsesEstimator).to receive(:split?).and_return(split)
    end

    it 'ticks the tracker, stores the result file and completes' do
      job = enqueue_job

      expect { job.perform_now }.to change(Export::ResultFile, :count).by(1)

      expect(job.tracker.reload).to have_attributes(progress: 3, total: 3)
      expect(job.tracker).to be_completed

      result = Export::ResultFile.sole
      expect(result.tracker).to eq(job.tracker)
      expect(result.name).to eq('input_responses.pdf')
      expect(result.expires_at).to be > Time.current
      expect(result.content.read).to eq('%PDF-1.4 fake')
    end

    it 'starts over from the first attempt\'s progress on a retry' do
      job = enqueue_job
      # A first attempt that collected both inputs before failing in the render.
      job.tracker.increment_progress(2)

      job.perform_now

      # Without the reset this would end at 5/5 (double-counted progress).
      expect(job.tracker.reload).to have_attributes(progress: 3, total: 3)
    end

    context 'when the estimate is above the single PDF limit' do
      let(:split) { true }
      let(:part_size) { 1 }

      before do
        allow_any_instance_of(Export::Pdf::InputResponsesEstimator).to receive(:respondents_per_part).and_return(part_size)
      end

      def zip_entries(result)
        Zip::InputStream.open(StringIO.new(result.content.read)) do |zip|
          [].tap { |names| while (entry = zip.get_next_entry) do names << entry.name end }
        end
      end

      it 'stores a ZIP with one PDF per part and counts one unit per input and per render' do
        job = enqueue_job
        job.perform_now

        result = Export::ResultFile.sole
        expect(result.name).to eq('input_responses.zip')
        expect(zip_entries(result)).to eq(%w[input_responses_001-001.pdf input_responses_002-002.pdf])
        expect(job.tracker.reload).to have_attributes(progress: 4, total: 4)
        expect(job.tracker).to be_completed
      end

      context 'when a part holds several respondents' do
        let(:part_size) { 2 }

        before { create(:native_survey_response, project: phase.project, creation_phase: phase) }

        it 'sizes the parts from the estimate and names the last, smaller part by its own range' do
          enqueue_job.perform_now

          expect(zip_entries(Export::ResultFile.sole)).to eq(%w[input_responses_001-002.pdf input_responses_003-003.pdf])
        end
      end

      it 'deletes the temp files of the parts and of the ZIP' do
        files = []
        allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf) { fake_pdf.tap { files << it } }
        allow(Tempfile).to(receive(:new).and_wrap_original { |original, *args| original.call(*args).tap { files << it } })

        enqueue_job.perform_now

        expect(files.size).to be >= 3 # 2 parts and the ZIP
        expect(files.map(&:path)).to all(be_nil)
      end

      it 'deletes the temp files when a part fails' do
        files = []
        calls = 0
        allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf) do
          calls += 1
          raise GotenbergClient::HttpError.new(503, 'timeout') if calls > 1 # Part 2 and its retry.

          fake_pdf.tap { files << it }
        end
        allow(Tempfile).to(receive(:new).and_wrap_original { |original, *args| original.call(*args).tap { files << it } })

        expect { enqueue_job.perform_now }.to raise_error(GotenbergClient::HttpError)

        expect(files.size).to be >= 2 # Part 1 and the partial ZIP
        expect(files.map(&:path)).to all(be_nil)
      end

      it 'numbers the parts, keeps the cover on the first part and the footer on the last' do
        renders = []
        allow(Export::Pdf::InputResponsesGenerator).to receive(:new).and_wrap_original do |original, *args, **kwargs|
          renders << kwargs
          original.call(*args, **kwargs)
        end

        enqueue_job.perform_now

        expect(renders.map { |r| r.slice(:number_offset, :total, :show_footer) }).to eq [
          { number_offset: 0, total: 2, show_footer: false },
          { number_offset: 1, total: 2, show_footer: true }
        ]
        expect(renders.map { |r| r[:cover][:include] }).to eq [cover[:include], false]
        expect(renders.pluck(:hide_unanswered)).to eq [true, true] # The default when not given.
      end

      it 'keeps the respondents of each part fixed when a response comes in during the export' do
        expected_ids = Export::Pdf::InputResponsesGenerator.ordered_inputs(phase).pluck(:id)
        rendered_ids = []
        allow(Export::Pdf::InputResponsesGenerator).to receive(:new).and_wrap_original do |original, *args, **kwargs|
          if kwargs[:number_offset]&.zero?
            # A draft started before the others is submitted after part 1.
            create(:native_survey_response, project: phase.project, creation_phase: phase, created_at: 1.year.ago)
          end
          rendered_ids << kwargs[:inputs].map(&:id) if kwargs.key?(:number_offset)
          original.call(*args, **kwargs)
        end

        enqueue_job.perform_now

        expect(rendered_ids).to eq(expected_ids.map { [it] })
      end

      it 'retries a failed part once without starting over' do
        calls = 0
        allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf) do
          calls += 1
          raise GotenbergClient::HttpError.new(503, 'timeout') if calls == 2

          fake_pdf
        end

        enqueue_job.perform_now

        expect(calls).to eq 3 # part 1, part 2 failed, part 2 again
        expect(Export::ResultFile.sole.name).to eq('input_responses.zip')
      end
    end
  end

  describe '#handle_error', :active_job_que_adapter do
    let(:job) { enqueue_job }

    it 'does not expire on the first failure' do
      allow(job).to receive(:error_count).and_return(1)
      expect(job).not_to receive(:expire)
      job.handle_error(StandardError.new)
    end

    it 'expires after the retry also failed' do
      allow(job).to receive(:error_count).and_return(2)
      expect(job).to receive(:expire)
      job.handle_error(StandardError.new)
    end
  end

  describe '#expire', :active_job_que_adapter do
    it 'completes the tracker so polling stops and a new export can start' do
      job = enqueue_job
      job.send(:expire)
      expect(job.tracker).to be_completed
    end
  end
end
