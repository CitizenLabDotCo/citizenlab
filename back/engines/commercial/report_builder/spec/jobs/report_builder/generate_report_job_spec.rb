# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::GenerateReportJob do
  subject(:enqueue_job) do
    described_class.with_tracking(owner: owner).perform_later(report, locale: 'en')
  end

  let(:owner) { create(:admin) }
  let(:phase) { create(:phase) }
  let(:report) { create(:report, phase: phase) }
  let(:composed_layout) do
    {
      'ROOT' => {
        'type' => 'div',
        'nodes' => ['textnode01'],
        'props' => { 'id' => 'e2e-content-builder-frame' },
        'custom' => {},
        'hidden' => false,
        'isCanvas' => true,
        'displayName' => 'div',
        'linkedNodes' => {}
      },
      'textnode01' => {
        'type' => { 'resolvedName' => 'TextMultiloc' },
        'nodes' => [],
        'props' => { 'text' => { 'en' => '<h2>The project</h2>' } },
        'custom' => {},
        'hidden' => false,
        'parent' => 'ROOT',
        'isCanvas' => false,
        'displayName' => 'TextMultiloc',
        'linkedNodes' => {}
      }
    }
  end

  describe '#perform_later with tracking', :active_job_que_adapter do
    it 'creates a tracker on the phase of the report' do
      job = nil
      expect { job = enqueue_job }
        .to change(QueJob, :count).by(1)
        .and change(Jobs::Tracker, :count).by(1)

      expect(job.tracker).to have_attributes(
        root_job_type: 'ReportBuilder::GenerateReportJob',
        context: phase,
        project_id: phase.project_id,
        owner_id: owner.id,
        total: 1,
        progress: 0
      )
    end
  end

  describe '#run', :active_job_que_adapter do
    before do
      allow_any_instance_of(ReportBuilder::Composition::ReportComposer)
        .to receive(:compose).and_return(composed_layout)
    end

    it 'writes the composed layout to the report and completes' do
      job = enqueue_job

      job.perform_now

      expect(report.reload.layout.craftjs_json).to eq composed_layout
      expect(job.tracker.reload).to have_attributes(progress: 1, total: 1)
      expect(job.tracker).to be_completed
    end

    # A chat turn revises what the last generation wrote, and is written in the
    # chat's language, so the chat has to follow the report rather than whoever
    # happened to open it first.
    it 'moves the chat to the language this generation wrote in' do
      report.chat!(locale: 'nl-NL')

      enqueue_job.perform_now

      expect(report.reload.chat.locale).to eq 'en'
    end

    describe 'the record of the run' do
      it 'writes which model ran, in the report conversation, and that it finished' do
        expect { enqueue_job.perform_now }.to change(AIAssistant::Run, :count).by(1)

        run = AIAssistant::Run.last
        expect(run.conversation).to eq report.chat
        expect(run.model).to be_present
        expect(run.kind).to eq 'generation'
        expect(run).not_to be_running
      end

      # The cancel endpoint marks the record, and the versions a run writes point at
      # it, so it has to exist before the first model call rather than after the last.
      it 'exists, and is running, from the start of the run' do
        expect(ReportBuilder::Composition::ReportComposer)
          .to receive(:new)
          .with(phase.project, locale: 'en', phase: phase, author: owner, layout_record: report.layout,
            run_record: having_attributes(kind: 'generation', stopped_because: nil))
          .and_call_original

        enqueue_job.perform_now
      end

      # A run that produced nothing is the one whose reasoning someone needs to read.
      it 'fills it in even when the run fails' do
        allow_any_instance_of(ReportBuilder::Composition::ReportComposer)
          .to receive(:compose).and_raise(ReportBuilder::Composition::ReportComposer::ComposeError, 'nope')

        expect { suppress(StandardError) { enqueue_job.perform_now } }
          .to change(AIAssistant::Run, :count).by(1)
        expect(AIAssistant::Run.last.stopped_because).to eq 'failed'
      end

      it 'marks the run as the one the report holds, once it is actually saved' do
        enqueue_job.perform_now

        expect(AIAssistant::Run.last.applied_at).to be_present
      end

      # The report is already saved by then: failing here would rerun minutes of
      # paid work to fix a bookkeeping row.
      it 'does not take the run down if it cannot be marked as saved' do
        allow_any_instance_of(AIAssistant::Run).to receive(:update!).and_call_original
        allow_any_instance_of(AIAssistant::Run)
          .to receive(:update!).with(hash_including(:applied_at))
          .and_raise(ActiveRecord::RecordInvalid)

        expect { enqueue_job.perform_now }.not_to raise_error
        expect(report.reload.layout.craftjs_json).to eq composed_layout
      end

      it 'does not take the run down if the record cannot be filled in' do
        allow_any_instance_of(AIAssistant::Run).to receive(:update!).and_raise(ActiveRecord::RecordInvalid)

        expect { enqueue_job.perform_now }.not_to raise_error
        expect(report.reload.layout.craftjs_json).to eq composed_layout
      end
    end

    it 'reports that the report was generated, which is what notifies the admin' do
      expect_any_instance_of(ReportBuilder::SideFxReportService)
        .to receive(:after_generate).with(report, owner)

      enqueue_job.perform_now
    end

    it 'composes for the project behind the phase, naming the phase it reports on' do
      expect(ReportBuilder::Composition::ReportComposer)
        .to receive(:new)
        .with(phase.project, locale: 'en', phase: phase, author: owner, layout_record: report.layout,
          run_record: kind_of(AIAssistant::Run))
        .and_call_original

      enqueue_job.perform_now
    end

    context 'when the report is about a whole project' do
      let(:report) { create(:report, project: phase.project) }

      it 'tracks against the project and composes without a phase' do
        expect(ReportBuilder::Composition::ReportComposer)
          .to receive(:new)
          .with(phase.project, locale: 'en', phase: nil, author: owner, layout_record: report.layout,
            run_record: kind_of(AIAssistant::Run))
          .and_call_original

        job = enqueue_job
        expect(job.tracker).to have_attributes(context: phase.project, project_id: phase.project_id)

        job.perform_now
        expect(report.reload.layout.craftjs_json).to eq composed_layout
      end
    end

    it 'starts over from the first attempt\'s progress on a retry' do
      job = enqueue_job
      job.tracker.increment_progress(1)

      job.perform_now

      expect(job.tracker.reload).to have_attributes(progress: 1, total: 1)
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
    it 'completes the tracker so polling stops and a new run can start' do
      job = enqueue_job
      job.send(:expire)
      expect(job.tracker).to be_completed
    end
  end
end
