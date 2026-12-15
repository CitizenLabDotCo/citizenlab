# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Report do
  subject(:report) { build(:report) }

  it 'can be associated to the same phase as another report' do
    report.phase = create(:report, :with_phase).phase

    expect { report.save! }.to change { described_class.where(phase: report.phase).count }.to(2)
  end

  it 'can be visible only if associated to a phase' do
    report.phase_id = nil
    report.visible = true
    expect(report).not_to be_valid
    expect(report.errors[:visible]).to include('is not included in the list')
  end

  it { is_expected.to validate_uniqueness_of(:name) }
  it { is_expected.to belong_to(:owner).class_name('User').optional }
  it { is_expected.to have_one(:layout).class_name('ContentBuilder::Layout').dependent(:destroy) }

  describe 'the trackers of its jobs' do
    def tracker(report)
      create(:jobs_tracker, root_job_type: ReportBuilder::GenerateReportJob.name, context: report, project: report.reported_project)
    end

    it 'go when the report is deleted, and those of its siblings stay' do
      report = create(:report, :with_project)
      tracker(report)
      sibling_tracker = tracker(create(:report, project: report.project))

      report.destroy!

      expect(Jobs::Tracker.all).to eq [sibling_tracker]
    end

    it 'go when the phase of the report is deleted' do
      report = create(:report, :with_phase)
      tracker(report)

      expect { report.phase.destroy! }.to change(Jobs::Tracker, :count).by(-1)
    end

    it 'go when the project of the report is deleted' do
      report = create(:report, :with_project)
      tracker(report)

      expect { report.project.destroy! }.to change(Jobs::Tracker, :count).by(-1)
    end
  end

  describe '#content_locale' do
    let(:report) { create(:report) }
    let(:asker) { build(:admin, locale: 'fr-BE') }

    it 'is the language of its chat, whoever asks' do
      report.chat!(locale: 'nl-BE')

      expect(report.content_locale(asker)).to eq 'nl-BE'
    end

    it 'is the language of the asker for a report without a chat' do
      expect(report.content_locale(asker)).to eq 'fr-BE'
    end
  end

  describe 'the project link' do
    it 'can be about the same project as another report' do
      report.project = create(:report, :with_project).project

      expect { report.save! }.to change { described_class.where(project: report.project).count }.to(2)
    end

    it 'cannot be about a phase and a project at once' do
      report.phase = create(:phase)
      report.project = create(:project)
      expect(report).not_to be_valid
      expect(report.errors[:project_id]).to include('must be blank')
    end

    describe '#reported_project' do
      it 'is the project itself for a project report' do
        project = create(:project)
        expect(build(:report, project: project).reported_project).to eq project
      end

      it "is the phase's project for a phase report" do
        phase = create(:phase)
        expect(build(:report, phase: phase).reported_project).to eq phase.project
      end

      it 'is nothing for a global report, which is about neither' do
        expect(build(:report).reported_project).to be_nil
      end
    end

    describe '#scope_project_ids' do
      it 'is the project for a project report' do
        project = create(:project)
        expect(build(:report, project: project).scope_project_ids).to eq [project.id]
      end

      it "is the phase's project for a phase report" do
        phase = create(:phase)
        expect(build(:report, phase: phase).scope_project_ids).to eq [phase.project_id]
      end

      it 'is nothing for a global report, which is about neither' do
        expect(build(:report).scope_project_ids).to be_nil
      end
    end
  end

  describe 'quarter' do
    it 'is valid if nil' do
      report.quarter = nil
      expect(report).to be_valid
    end

    it 'is valid if between 1 and 4' do
      report.quarter = 2
      expect(report).to be_valid
    end

    it 'is invalid if less than 1' do
      report.quarter = 0
      expect(report).not_to be_valid
    end

    it 'is invalid if greater than 4' do
      report.quarter = 5
      expect(report).not_to be_valid
    end
  end

  describe 'year' do
    it 'is valid if nil' do
      report.year = nil
      expect(report).to be_valid
    end

    it 'is valid if between 2024 and 2050' do
      report.year = 2025
      expect(report).to be_valid
    end

    it 'is invalid if less than 2024' do
      report.year = 2023
      expect(report).not_to be_valid
    end

    it 'is invalid if greater than 2050' do
      report.year = 2051
      expect(report).not_to be_valid
    end
  end

  describe 'user deletion' do
    it 'keeps reports that the user owned' do
      report = create(:report)
      user = report.owner
      expect(user.destroy).to be_truthy
      expect(report.reload.owner).to be_nil
    end
  end

  describe '.listable' do
    def generation_tracker(report, completed: false, updated_at: Time.current)
      create(
        :jobs_tracker,
        root_job_type: ReportBuilder::GenerateReportJob.name,
        context: report,
        project: report.project,
        completed_at: completed ? Time.current : nil,
        created_at: 4.hours.ago,
        updated_at: updated_at
      )
    end

    it 'hides an empty project report while the run that is filling it is under way' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: {})
      generation_tracker(report)

      expect(described_class.listable).not_to include(report)
    end

    it 'lists an empty project report while another report of the project is being generated' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: {})
      generation_tracker(create(:report, project: report.project))

      expect(described_class.listable).to include(report)
    end

    it 'lists an empty project report once the run is over, so it can be opened or deleted' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: {})
      generation_tracker(report, completed: true)

      expect(described_class.listable).to include(report)
    end

    it 'lists an empty project report whose run never completed but is long past, rather than hiding it for good' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: {})
      generation_tracker(report, updated_at: 4.hours.ago)

      expect(described_class.listable).to include(report)
    end

    it 'hides an empty project report whose job has been quiet for a while but is still in the queue' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: {})
      generation_tracker(report, updated_at: 2.hours.ago)

      expect(described_class.listable).not_to include(report)
    end

    it 'lists an empty project report whose job is gone from the queue, tracker open or not' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: {})
      generation_tracker(report).root_job.update!(expired_at: Time.current)

      expect(described_class.listable).to include(report)
    end

    it 'lists a project report with content even while it is being generated again' do
      report = create(:report, :with_project)
      report.layout.update!(craftjs_json: { 'ROOT' => { 'type' => 'div' } })
      generation_tracker(report)

      expect(described_class.listable).to include(report)
    end

    it 'lists a report that is not about a project even while it is empty' do
      report = create(:report)
      report.layout.update!(craftjs_json: {})

      expect(described_class.listable).to include(report)
    end
  end

  describe '#running_generation_tracker' do
    let(:report) { create(:report, :with_project) }

    def generation_tracker(report, completed: false, updated_at: Time.current)
      create(
        :jobs_tracker,
        root_job_type: ReportBuilder::GenerateReportJob.name,
        context: report,
        project: report.project,
        completed_at: completed ? Time.current : nil,
        created_at: 4.hours.ago,
        updated_at: updated_at
      )
    end

    it 'is the tracker of a run that is under way' do
      tracker = generation_tracker(report)

      expect(report.running_generation_tracker).to eq tracker
    end

    it 'is nothing once the run has completed' do
      generation_tracker(report, completed: true)

      expect(report.running_generation_tracker).to be_nil
    end

    it 'is nothing for a run on another report of the same project' do
      generation_tracker(create(:report, project: report.project))

      expect(report.running_generation_tracker).to be_nil
    end

    it 'is nothing for a tracker left open long enough to be presumed dead' do
      generation_tracker(report, updated_at: ReportBuilder::Report::JOB_ASSUMED_STUCK_AFTER.ago - 1.minute)

      expect(report.running_generation_tracker).to be_nil
    end

    it 'is the tracker of a job that has been quiet for a while but is still in the queue' do
      tracker = generation_tracker(report, updated_at: 2.hours.ago)

      expect(report.running_generation_tracker).to eq tracker
    end

    it 'is nothing once the job is gone from the queue, tracker open or not' do
      generation_tracker(report).root_job.update!(finished_at: Time.current)

      expect(report.running_generation_tracker).to be_nil
    end
  end

  describe '#last_generation' do
    def generation(stopped:, saved:, at:)
      create(:report_run, report: report, kind: 'generation',
        stopped_because: stopped, applied_at: saved ? at : nil, created_at: at)
    end

    let(:report) { create(:report) }

    it 'is the run whose work the report holds' do
      wrote_it = generation(stopped: 'done', saved: true, at: 2.hours.ago)

      expect(report.last_generation).to eq wrote_it
    end

    # Whatever the reason it stopped, a run that saved nothing did not write what is
    # on screen, so it is not the run the report came from.
    it 'skips a later run that stopped without saving' do
      wrote_it = generation(stopped: 'done', saved: true, at: 2.hours.ago)
      generation(stopped: 'round_cap', saved: false, at: 1.hour.ago)
      generation(stopped: 'failed', saved: false, at: 30.minutes.ago)

      expect(report.last_generation).to eq wrote_it
    end

    it 'is nothing while no run has saved' do
      generation(stopped: 'failed', saved: false, at: 1.hour.ago)

      expect(report.last_generation).to be_nil
    end
  end

  describe '#fail_chat_turn!' do
    let(:report) { create(:report) }
    let(:chat) { report.chat!(locale: 'en') }

    it 'tells the admin the turn failed and lets them ask again' do
      chat.update!(status: 'running', turn_started_at: Time.current)

      report.fail_chat_turn!('turn_failed')

      expect(chat.reload).to have_attributes(status: 'failed', last_error_code: 'turn_failed')
      expect(chat.messages.last).to have_attributes(
        role: 'assistant', content: described_class::FAILED_TURN_REPLY, replayed: false, run_id: nil
      )
    end

    it 'leaves a chat alone that is not waiting for an answer' do
      expect { report.fail_chat_turn!('turn_failed') }.not_to change { chat.reload.messages.count }
      expect(chat).to be_idle
    end
  end

  describe '#recover_lost_runs!' do
    let(:report) { create(:report) }
    let(:chat) { report.chat!(locale: 'en') }
    let(:lost) { described_class::RUN_ASSUMED_LOST_AFTER.ago - 1.minute }

    it 'fails a chat turn whose job never came back, and the run it left going' do
      chat.update!(status: 'running', turn_started_at: lost)
      run = create(:report_run, report: report, kind: 'revision', stopped_because: nil, updated_at: lost)

      report.recover_lost_runs!

      expect(chat.reload).to have_attributes(status: 'failed', last_error_code: 'turn_timed_out')
      expect(run.reload.stopped_because).to eq 'failed'
    end

    # A generation is not a chat turn, but a lost one is offered to stop forever all the same.
    it 'fails a lost generation too' do
      run = create(:report_run, report: report, stopped_because: nil, updated_at: lost)

      report.recover_lost_runs!

      expect(run.reload.stopped_because).to eq 'failed'
    end

    describe 'a run that outlives the job attempt that started it' do
      def generation_tracker(updated_at: Time.current)
        create(
          :jobs_tracker,
          root_job_type: ReportBuilder::GenerateReportJob.name, context: report, updated_at: updated_at
        )
      end

      it 'leaves a long run alone that showed a sign of life recently' do
        run = create(:report_run, report: report, stopped_because: nil, created_at: 3.hours.ago, updated_at: 5.minutes.ago)

        report.recover_lost_runs!

        expect(run.reload).to be_running
      end

      it 'leaves a quiet run alone while its job is still in the queue' do
        run = create(:report_run, report: report, stopped_because: nil, updated_at: lost)
        generation_tracker

        report.recover_lost_runs!

        expect(run.reload).to be_running
      end

      it 'fails a quiet run whose job is gone from the queue' do
        run = create(:report_run, report: report, stopped_because: nil, updated_at: lost)
        generation_tracker.root_job.update!(expired_at: Time.current)

        report.recover_lost_runs!

        expect(run.reload.stopped_because).to eq 'failed'
      end

      it 'does not count the job of a chat turn as the job of a generation' do
        run = create(:report_run, report: report, stopped_because: nil, updated_at: lost)
        create(:jobs_tracker, root_job_type: ReportBuilder::ReviseReportJob.name, context: report)

        report.recover_lost_runs!

        expect(run.reload.stopped_because).to eq 'failed'
      end

      it 'fails a run that has been quiet for longer than any queue, even with its job still there' do
        run = create(
          :report_run, report: report, stopped_because: nil,
          updated_at: described_class::JOB_ASSUMED_STUCK_AFTER.ago - 1.minute
        )
        generation_tracker

        report.recover_lost_runs!

        expect(run.reload.stopped_because).to eq 'failed'
      end

      it 'asks for the work of a run it gives up on to be cleared up', :active_job_que_adapter do
        create(:report_run, report: report, stopped_because: nil, updated_at: lost)

        expect { report.recover_lost_runs! }
          .to change { QueJob.by_job_class(ReportBuilder::DiscardOrphanedRunWorkJob).count }.by(1)
        expect { report.recover_lost_runs! }
          .not_to change { QueJob.by_job_class(ReportBuilder::DiscardOrphanedRunWorkJob).count }
      end
    end

    it 'leaves a turn alone that may still be going' do
      chat.update!(status: 'running', turn_started_at: 10.minutes.ago)
      run = create(:report_run, report: report, kind: 'revision', stopped_because: nil, updated_at: 10.minutes.ago)

      report.recover_lost_runs!

      expect(chat.reload).to be_running
      expect(run.reload).to be_running
    end

    it 'does nothing for a report nobody has chatted about' do
      expect { report.recover_lost_runs! }.not_to raise_error
    end
  end

  describe '#current_chat_turn?' do
    let(:report) { create(:report) }
    let(:chat) { report.chat!(locale: 'en') }
    let(:turn) { chat.messages.create!(role: 'user', content: 'shorter please', replayed: false) }

    it 'is true for the turn the chat is waiting on' do
      chat.update!(status: 'running', turn_started_at: Time.current)

      expect(report.current_chat_turn?(turn.id)).to be true
    end

    # What a job that waited out the queue comes back to: its turn was given up on and
    # the admin asked again.
    it 'is false once a newer turn has taken its place' do
      turn
      chat.messages.create!(role: 'user', content: 'and add a chart', replayed: false)
      chat.update!(status: 'running', turn_started_at: Time.current)

      expect(report.current_chat_turn?(turn.id)).to be false
    end

    it 'is false while nothing is waiting for an answer' do
      expect(report.current_chat_turn?(turn.id)).to be false
    end

    it 'is false for a report nobody has chatted about' do
      expect(report.current_chat_turn?(SecureRandom.uuid)).to be false
    end
  end

  describe 'deletion' do
    it 'takes the runs and the conversation they wrote with it' do
      report = create(:report)
      run = create(:report_run, report: report)
      run.append_message!(role: 'user', content: 'Generate the report.', displayed: false)

      expect { report.destroy! }
        .to change(AIAssistant::Run, :count).by(-1)
        .and change(AIAssistant::Conversation, :count).by(-1)
        .and change(AIAssistant::Message, :count).by(-1)
    end

    it 'takes its ready notifications with it, rather than being refused by the foreign key' do
      report = create(:report, :with_phase)
      notification = Notifications::ReportGenerated.create!(
        recipient: create(:admin),
        report: report,
        project: report.reported_project,
        phase: report.phase
      )

      expect { report.destroy! }.not_to raise_error
      expect(Notification.where(id: notification.id)).to be_empty
    end
  end
end
