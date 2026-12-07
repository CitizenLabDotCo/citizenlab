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
    it 'creates a tracker on the report, in the project of its phase' do
      job = nil
      expect { job = enqueue_job }
        .to change(QueJob, :count).by(1)
        .and change(Jobs::Tracker, :count).by(1)

      expect(job.tracker).to have_attributes(
        root_job_type: 'ReportBuilder::GenerateReportJob',
        context: report,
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

    # The chat holds what admins said to each other. A later generation in another
    # language does not rewrite that, so it does not change the language either.
    it 'leaves the chat in the language it was opened in' do
      report.chat!(locale: 'nl-NL')

      enqueue_job.perform_now

      expect(report.reload.chat.locale).to eq 'nl-NL'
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
            run_record: having_attributes(kind: 'generation', stopped_because: nil), heartbeat: kind_of(Proc))
          .and_call_original

        enqueue_job.perform_now
      end

      # A run that produced nothing is the one whose reasoning someone needs to read.
      # It is still running, though: the retry continues it.
      it 'fills it in even when the attempt fails, and leaves the run going' do
        allow_any_instance_of(ReportBuilder::Composition::ReportComposer)
          .to receive(:compose).and_raise(ReportBuilder::Composition::ReportComposer::ComposeError, 'nope')

        expect { suppress(StandardError) { enqueue_job.perform_now } }
          .to change(AIAssistant::Run, :count).by(1)
        expect(AIAssistant::Run.last).to have_attributes(model: be_present, stopped_because: nil)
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
          run_record: kind_of(AIAssistant::Run), heartbeat: kind_of(Proc))
        .and_call_original

      enqueue_job.perform_now
    end

    context 'when the report is about a whole project' do
      let(:report) { create(:report, project: phase.project) }

      it 'tracks against the report, in its project, and composes without a phase' do
        expect(ReportBuilder::Composition::ReportComposer)
          .to receive(:new)
          .with(phase.project, locale: 'en', phase: nil, author: owner, layout_record: report.layout,
            run_record: kind_of(AIAssistant::Run), heartbeat: kind_of(Proc))
          .and_call_original

        job = enqueue_job
        expect(job.tracker).to have_attributes(context: report, project_id: phase.project_id)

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

  it 'runs below the default priority, on the worker threads that take any job' do
    expect(described_class.priority).to eq 60
  end

  describe 'a run that outlives an attempt', :active_job_que_adapter do
    let(:client) { instance_double(Aws::BedrockRuntime::Client) }
    let(:content_block) { Struct.new(:text, :tool_use) }
    let(:converse_calls) { [] }

    before do
      SettingsService.new.activate_feature!('llm_reporting')
      allow(Aws::BedrockRuntime::Client).to receive(:new).and_return(client)
      allow(ReportBuilder::Composition::SystemPrompt)
        .to receive(:new).and_return(instance_double(ReportBuilder::Composition::SystemPrompt, text: 'Write reports.'))
      allow(ReportBuilder::Composition::Translator).to receive(:new).and_return(
        instance_double(ReportBuilder::Composition::Translator, usage: {}).tap do |translator|
          allow(translator).to receive(:call) { |texts| texts.transform_values { |text| { 'en' => text } } }
        end
      )
      # The render after composing finds nothing to repair.
      allow(ReportBuilder::Composition::BlockChecker).to receive(:new).and_return(
        instance_double(ReportBuilder::Composition::BlockChecker, layout_target: {}, check: { text: 'ok' })
      )
    end

    def response(blocks, stop_reason)
      usage = Struct.new(:input_tokens, :output_tokens, :cache_read_input_tokens, :cache_write_input_tokens)
      Struct.new(:output, :stop_reason, :usage).new(
        Struct.new(:message).new(Struct.new(:role, :content).new('assistant', blocks)),
        stop_reason,
        usage.new(100, 20, 0, 0)
      )
    end

    def patch
      call = Struct.new(:tool_use_id, :name, :input).new('tu_1', 'patch_layout', { 'nodes' => composed_layout })
      response([content_block.new(nil, call)], 'tool_use')
    end

    def done
      response([content_block.new('Wrote the report.', nil)], 'end_turn')
    end

    # The model patches the report in its first round. The second round is where the
    # attempt ends, and every round after that the model is done.
    def stub_rounds(second_round)
      allow(client).to receive(:converse) do |args|
        converse_calls << args[:messages].deep_dup
        case converse_calls.size
        when 1 then patch
        when 2 then second_round.call
        else done
        end
      end
    end

    # A stand-in for a deploy. A kill raises nothing in the job at all, but a
    # SignalException leaves the same thing behind: que's error handling never ran.
    it 'continues the same run from its checkpoint when the job is killed and run again' do
      stub_rounds(-> { raise Interrupt })
      job = enqueue_job

      expect { job.perform_now }.to raise_error(Interrupt)

      expect(job.que_job.reload).to have_attributes(finished_at: nil, expired_at: nil, error_count: 0)
      run = AIAssistant::Run.sole
      expect(run).to be_running
      expect(run.checkpoint).to include('layout' => composed_layout, 'rounds' => { 'compose' => 1 })
      expect(report.reload.layout.craftjs_json).not_to eq composed_layout

      expect { job.perform_now }.not_to change(AIAssistant::Run, :count)

      # One more round, not the report all over again.
      expect(converse_calls.size).to eq 3
      expect(report.reload.layout.craftjs_json).to eq composed_layout
      expect(run.reload).to have_attributes(stopped_because: 'done', applied_at: be_present)
      expect(run.checkpoint).to include('attempts' => 1, 'rounds' => { 'compose' => 1 })
      # Both attempts' rounds, though the killed one never reported its own.
      expect(run.usage).to include('input_tokens' => 200)
      expect(job.tracker).to be_completed
    end

    it 'continues the same run on a retry after a failure, and adds up what the attempts cost' do
      stub_rounds(-> { raise StandardError, 'rate exceeded' })
      job = enqueue_job

      expect { job.perform_now }.to raise_error(StandardError, 'rate exceeded')
      run = AIAssistant::Run.sole
      expect(run).to have_attributes(stopped_because: nil, usage: include('input_tokens' => 100))

      expect { job.perform_now }.not_to change(AIAssistant::Run, :count)

      expect(run.reload).to have_attributes(stopped_because: 'done', usage: include('input_tokens' => 200))
      expect(report.reload.layout.craftjs_json).to eq composed_layout
    end

    it 'does not reset the tracker when it adopts a run' do
      stub_rounds(-> { raise StandardError, 'rate exceeded' })
      job = enqueue_job
      suppress(StandardError) { job.perform_now }

      expect_any_instance_of(Jobs::Tracker).not_to receive(:update!)

      job.perform_now
    end

    it 'shows the tracker a sign of life with every checkpoint' do
      stub_rounds(-> { done })
      job = enqueue_job
      job.tracker.update_columns(updated_at: 2.hours.ago)

      job.perform_now

      expect(job.tracker.updated_at).to be > 1.minute.ago
    end

    # Left running by a job that is gone. Its checkpoint holds an older report.
    it 'does not adopt a run that was going before this job was enqueued' do
      stale = create(:report_run, report: report, stopped_because: nil, checkpoint: { 'layout' => {} })
      stub_rounds(-> { done })
      job = enqueue_job

      expect { job.perform_now }.to change(AIAssistant::Run, :count).by(1)
      expect(stale.reload.checkpoint).to eq('layout' => {})
    end

    it 'starts a new run when the earlier one was given up on' do
      stub_rounds(-> { raise StandardError, 'rate exceeded' })
      job = enqueue_job
      suppress(StandardError) { job.perform_now }
      AIAssistant::Run.sole.update!(stopped_because: 'failed')
      converse_calls.clear
      stub_rounds(-> { done })

      expect { job.perform_now }.to change(AIAssistant::Run, :count).by(1)
      expect(converse_calls.first.sole[:content].first[:text]).to include 'Generate the report.'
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

    # No attempt is left to continue the run, and nothing else would end it.
    it 'fails the run it leaves behind and asks for its work to be cleared up' do
      job = enqueue_job
      run = create(:report_run, report: report, stopped_because: nil)

      expect { job.send(:expire) }
        .to change { QueJob.by_job_class(ReportBuilder::DiscardOrphanedRunWorkJob).count }.by(1)

      expect(run.reload.stopped_because).to eq 'failed'
    end
  end
end
