# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::ReviseReportJob do
  subject(:enqueue_job) do
    described_class
      .with_tracking(owner: owner)
      .perform_later(report, instruction: 'make it shorter', locale: 'en', craftjs_json: nil, turn_id: turn.id)
  end

  let(:owner) { create(:admin) }
  let(:phase) { create(:phase) }
  let(:report) { create(:report, phase: phase) }
  # As the controller leaves it: the admin's words, for the panel only, and a turn running.
  let!(:chat) do
    report.chat!(locale: 'en').tap { |chat| chat.update!(status: 'running', turn_started_at: Time.current) }
  end
  let!(:turn) { chat.messages.create!(role: 'user', content: 'make it shorter', replayed: false) }
  let(:revised_layout) do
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
        'props' => { 'text' => { 'en' => '<h2>Short</h2>' } },
        'custom' => {},
        'hidden' => false,
        'parent' => 'ROOT',
        'isCanvas' => false,
        'displayName' => 'TextMultiloc',
        'linkedNodes' => {}
      }
    }
  end

  def shown = chat.reload.messages.displayed.to_a

  def stub_revision(result, stopped: 'done')
    allow_any_instance_of(ReportBuilder::Composition::ReportComposer)
      .to receive(:revise).and_return(result)
    allow_any_instance_of(ReportBuilder::Composition::ReportComposer)
      .to receive(:stopped_because).and_return(stopped)
  end

  it 'runs below the default priority, on the worker threads that take any job' do
    expect(described_class.priority).to eq 60
  end

  describe '#perform_later with tracking', :active_job_que_adapter do
    it 'creates a tracker on the report, in the project of its phase' do
      job = nil
      expect { job = enqueue_job }.to change(Jobs::Tracker, :count).by(1)

      expect(job.tracker).to have_attributes(
        root_job_type: 'ReportBuilder::ReviseReportJob',
        context: report,
        project_id: phase.project_id,
        owner_id: owner.id,
        total: 1
      )
    end

    context 'when the report is about a whole project' do
      let(:report) { create(:report, :with_project) }

      it 'creates a tracker on the report, in its project' do
        expect(enqueue_job.tracker).to have_attributes(context: report, project_id: report.project_id)
      end
    end
  end

  describe '#run', :active_job_que_adapter do
    it 'writes the revised layout and answers in the chat' do
      stub_revision({ layout: revised_layout, reply: 'Trimmed the summary.' })
      job = enqueue_job

      job.perform_now

      expect(report.reload.layout.craftjs_json).to eq revised_layout
      expect(shown.last).to have_attributes(role: 'assistant', content: 'Trimmed the summary.', replayed: false)
      expect(job.tracker.reload).to be_completed
    end

    it 'makes sure a renderer runs, so the turn can add charts' do
      stub_revision({ layout: revised_layout, reply: 'Trimmed the summary.' })
      starter = instance_double(ContentBuilder::CustomBlocks::RendererStarter, call: true)
      allow(ContentBuilder::CustomBlocks::RendererStarter).to receive(:new).and_return(starter)

      enqueue_job.perform_now

      expect(starter).to have_received(:call)
    end

    it 'adds the change to the version history as made by the AI for the admin' do
      stub_revision({ layout: revised_layout, reply: 'Trimmed the summary.' })

      enqueue_job.perform_now

      expect(report.edits.sole).to have_attributes(user: owner, source: 'ai', kind: 'content')
    end

    it 'answers without touching the report when nothing was asked to change' do
      stub_revision({ layout: nil, reply: 'The chart shows weekly participants.' })
      job = enqueue_job

      expect { job.perform_now }.not_to change { report.reload.layout.craftjs_json }
      expect(report.edits).to be_empty

      expect(shown.last.content).to eq 'The chart shows weekly participants.'
    end

    it 'still answers when the model returned no closing sentence' do
      stub_revision({ layout: revised_layout, reply: nil })

      enqueue_job.perform_now

      expect(shown.last.content).to be_present
    end

    it 'revises the layout from the editor, so unsaved edits are not overwritten' do
      editor_layout = { 'ROOT' => { 'type' => 'div', 'nodes' => [], 'props' => {} } }
      expect_any_instance_of(ReportBuilder::Composition::ReportComposer)
        .to receive(:revise)
        .with(hash_including(current_layout: editor_layout))
        .and_return({ layout: nil, reply: 'ok' })

      described_class
        .with_tracking(owner: owner)
        .perform_later(report, instruction: 'x', locale: 'en', craftjs_json: editor_layout, turn_id: turn.id)
        .perform_now
    end

    it 'falls back to the stored layout when no editor layout came with the turn' do
      expect_any_instance_of(ReportBuilder::Composition::ReportComposer)
        .to receive(:revise)
        .with(hash_including(current_layout: report.layout.craftjs_json))
        .and_return({ layout: nil, reply: 'ok' })

      enqueue_job.perform_now
    end

    # The panel reads this from the run the reply belongs to.
    it 'records the reply as part of a run that saved the report only when it changed it' do
      stub_revision({ layout: revised_layout, reply: 'Trimmed it.' })
      enqueue_job.perform_now
      changed = AIAssistant::Run.newest_first.first
      expect(changed).to be_applied
      expect(shown.last.run_id).to eq changed.id

      stub_revision({ layout: nil, reply: 'It shows weekly participants.' })
      chat.update!(status: 'running')
      next_turn = chat.messages.create!(role: 'user', content: 'what is that', replayed: false)
      described_class.with_tracking(owner: owner)
        .perform_later(report, instruction: 'what is that', locale: 'en', craftjs_json: nil, turn_id: next_turn.id)
        .perform_now
      unchanged = AIAssistant::Run.newest_first.first
      expect(unchanged).not_to be_applied
      expect(shown.last.run_id).to eq unchanged.id
    end

    it 'passes the conversation so far, tool calls included, so a turn continues the last one' do
      # applied_at is what marks this run as the one the report holds, and so
      # the one the conversation continues from.
      generation = create(:report_run, report: report, kind: 'generation', stopped_because: 'done',
        applied_at: Time.current)
      generation.append_message!(role: 'user', content: 'Generate the report.', displayed: false)
      generation.append_message!(role: 'assistant', displayed: false).tool_calls.create!(
        tool_use_id: 't1', name: 'get_layout', arguments: {}, status: 'auto_executed', result: 'empty'
      )
      generation.append_message!(role: 'assistant', content: 'Wrote it.', displayed: false)
      expect_any_instance_of(ReportBuilder::Composition::ReportComposer)
        .to receive(:revise)
        .with(hash_including(instruction: 'make it shorter', history: [
          { role: 'user', content: [{ text: 'Generate the report.' }] },
          { role: 'assistant', content: [{ tool_use: { tool_use_id: 't1', name: 'get_layout', input: {} } }] },
          { role: 'user', content: [{ tool_result: { tool_use_id: 't1', content: [{ text: 'empty' }], status: 'success' } }] },
          { role: 'assistant', content: [{ text: 'Wrote it.' }] }
        ]))
        .and_return({ layout: nil, reply: 'ok' })

      enqueue_job.perform_now
    end

    it 'ends the turn, so the admin can ask again' do
      stub_revision({ layout: nil, reply: 'ok' })

      enqueue_job.perform_now

      expect(chat.reload).to be_idle
    end

    # The admin was told it failed, and may have asked again since.
    it 'does nothing for a turn that was given up on while it waited' do
      chat.fail_turn!('turn_timed_out')
      job = enqueue_job

      expect { job.perform_now }.not_to change(AIAssistant::Run, :count)
      expect(job.tracker.reload).to be_completed
    end

    it 'records the turn as a run of its own, so the next turn can continue it' do
      stub_revision({ layout: revised_layout, reply: 'Trimmed it.' })

      expect { enqueue_job.perform_now }.to change(AIAssistant::Run, :count).by(1)

      run = AIAssistant::Run.newest_first.first
      expect(run).to have_attributes(conversation: chat, kind: 'revision', stopped_because: 'done')
    end

    it 'says in the chat when it was stopped before finishing' do
      stub_revision({ layout: revised_layout, reply: nil }, stopped: 'cancelled')

      enqueue_job.perform_now

      expect(shown.last.content).to include 'Stopped'
      expect(AIAssistant::Run.newest_first.first).to be_applied
    end

    # Its turn was given up on and the admin asked again, so the chat is running for
    # the newer question. Answering the old one would also end the newer turn.
    it 'does nothing for a turn the chat has moved on from' do
      stub_revision({ layout: nil, reply: 'ok' })
      job = enqueue_job
      chat.fail_turn!('turn_timed_out')
      chat.messages.create!(role: 'user', content: 'and add a chart', replayed: false)
      chat.update!(status: 'running', turn_started_at: Time.current)

      expect { job.perform_now }.not_to change(AIAssistant::Run, :count)

      expect(shown.map(&:content)).to end_with 'and add a chart'
      expect(chat.reload).to be_running
      expect(job.tracker.reload).to be_completed
    end

    it 'leaves a newer turn alone when the chat moves on while it is working' do
      allow_any_instance_of(ReportBuilder::Composition::ReportComposer).to receive(:revise) do
        chat.messages.create!(role: 'user', content: 'and add a chart', replayed: false)
        { layout: nil, reply: 'ok' }
      end
      allow_any_instance_of(ReportBuilder::Composition::ReportComposer)
        .to receive(:stopped_because).and_return('done')

      enqueue_job.perform_now

      expect(shown.map(&:content)).not_to include 'ok'
      expect(chat.reload).to be_running
    end

    # The clock is what tells the panel a turn was lost, and a retry is not a turn
    # that was lost.
    it 'gives each attempt the whole window' do
      stub_revision({ layout: nil, reply: 'ok' })
      chat.update!(turn_started_at: 50.minutes.ago)

      expect { enqueue_job.perform_now }.to(change { chat.reload.turn_started_at })
    end
  end

  describe 'when it finally fails', :active_job_que_adapter do
    it 'says so in the chat rather than leaving the panel waiting' do
      job = enqueue_job

      job.send(:expire)

      expect(shown.last).to have_attributes(role: 'assistant', run_id: nil)
      expect(chat.reload).to have_attributes(status: 'failed', last_error_code: 'turn_failed')
      expect(job.tracker).to be_completed
    end
  end
end
