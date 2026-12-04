# frozen_string_literal: true

require 'rails_helper'

# Each figure counts inside the set of projects it is given. Every example also puts data
# in a project outside the set, which must not count.
describe ContentBuilder::LiveFigures::Figures do
  let(:project) { create(:project) }
  let(:outside) { create(:project) }
  let(:projects) { Project.where(id: project) }

  describe 'Participants' do
    before_all { Analytics::PopulateDimensionsService.populate_types }

    it 'counts distinct participants in the set' do
      author = create(:user)
      idea = create(:idea, project: project, author: author)
      create(:comment, idea: idea, author: author)
      create(:comment, idea: idea)
      create(:idea, project: outside)

      expect(described_class::Participants.call(projects)).to eq 2
    end
  end

  describe 'inputs by type' do
    let(:proposals_project) { create(:single_phase_proposals_project) }
    let(:survey_project) { create(:single_phase_native_survey_project) }
    let(:projects) { Project.where(id: [project, proposals_project, survey_project]) }

    before do
      create(:idea, project: project)
      create(:idea, project: project, publication_status: 'draft')
      create(:common_ground_input, project: project, phase: create(:common_ground_phase, :ongoing, project: project))
      create(:proposal, project: proposals_project)
      create(:native_survey_response, project: survey_project)
      create(:idea, project: outside)
    end

    it 'counts published ideas and Common Ground inputs as ideas' do
      expect(described_class::Ideas.call(projects)).to eq 2
    end

    it 'counts published proposals' do
      expect(described_class::Proposals.call(projects)).to eq 1
    end

    it 'counts published survey responses, never as ideas' do
      expect(described_class::SurveyResponses.call(projects)).to eq 1
    end
  end

  describe 'Comments' do
    it 'sums the published comments of the projects' do
      idea = create(:idea, project: project)
      create_list(:comment, 2, idea: idea)
      create(:comment, idea: idea, publication_status: 'deleted')
      create(:comment, idea: create(:idea, project: outside))

      expect(described_class::Comments.call(projects)).to eq 2
    end
  end

  describe 'votes' do
    let!(:ended) { create(:budgeting_phase, project: project, start_at: 10.days.ago, end_at: 1.day.ago) }
    let!(:running) { create(:budgeting_phase, project: project, start_at: Time.zone.today, end_at: 10.days.from_now) }

    before do
      ended.update_columns(votes_count: 5, manual_votes_count: 2)
      running.update_columns(votes_count: 7, manual_votes_count: 3)
      create(:budgeting_phase, project: outside).update_columns(votes_count: 11, manual_votes_count: 13)
    end

    it 'counts online votes from ended phases only, so no running total shows' do
      expect(described_class::OnlineVotes.call(projects)).to eq 5
    end

    it 'counts offline votes from all phases' do
      expect(described_class::OfflineVotes.call(projects)).to eq 5
    end
  end

  describe 'events' do
    before do
      create(:event, project: project, start_at: 3.days.ago, end_at: 2.days.ago).update_columns(attendees_count: 4)
      create(:event, project: project, start_at: 2.days.from_now, end_at: 3.days.from_now).update_columns(attendees_count: 6)
      create(:event, project: outside, start_at: 3.days.ago, end_at: 2.days.ago).update_columns(attendees_count: 8)
    end

    it 'counts the events that have ended' do
      expect(described_class::EventsHeld.call(projects)).to eq 1
    end

    it 'sums the registrations for all events' do
      expect(described_class::EventRegistrations.call(projects)).to eq 10
    end
  end

  describe 'statuses and official responses' do
    let(:proposals_project) { create(:single_phase_proposals_project) }
    let(:survey_project) { create(:single_phase_native_survey_project) }
    let(:projects) { Project.where(id: [project, proposals_project, survey_project]) }
    let(:proposed) { create(:idea_status_proposed) }
    let(:accepted) { create(:idea_status, :ideation, code: 'accepted') }
    let(:expired) { create(:proposal_status_expired) }

    before do
      create(:idea, project: project, idea_status: proposed)
      create(:idea, project: project, idea_status: accepted).tap { |idea| create(:official_feedback, idea: idea) }
      create(:proposal, project: proposals_project, idea_status: expired).tap { |idea| create(:official_feedback, idea: idea) }
      create(:native_survey_response, project: survey_project)
      create(:idea, project: outside, idea_status: accepted).tap { |idea| create(:official_feedback, idea: idea) }
    end

    it 'counts ideas and proposals by status code' do
      expect(described_class::InputsByStatus.call(projects))
        .to eq('proposed' => 1, 'accepted' => 1, 'expired' => 1)
    end

    it 'counts the ideas and proposals with an official response' do
      expect(described_class::InputsWithOfficialResponse.call(projects)).to eq 2
    end
  end

  describe 'open and finished projects' do
    def project_with_phase(end_at:, status: 'published')
      create(:project, admin_publication_attributes: { publication_status: status }).tap do |project|
        create(:phase, project: project, start_at: 20.days.ago, end_at: end_at)
      end
    end

    let!(:finished) { project_with_phase(end_at: 1.day.ago) }
    let!(:running) { project_with_phase(end_at: 10.days.from_now) }
    let!(:open_ended) { project_with_phase(end_at: nil) }
    let!(:archived) { project_with_phase(end_at: 10.days.from_now, status: 'archived') }
    let!(:archived_without_phases) { create(:project, admin_publication_attributes: { publication_status: 'archived' }) }
    let!(:running_with_report) do
      project_with_phase(end_at: 10.days.from_now).tap do |project|
        create(:report, :visible, phase: project.phases.first)
      end
    end
    let(:projects) { Project.where.not(id: outside) }

    before { create(:phase, project: outside, start_at: 20.days.ago, end_at: 1.day.ago) }

    it 'counts archived projects with phases, and published ones that ended or show a report' do
      expect(described_class::ProjectsFinished.finished(projects))
        .to contain_exactly(finished, archived, running_with_report)
    end

    it 'counts the other published projects as open, so the two never overlap' do
      expect(described_class::ProjectsOpen.call(projects)).to eq 2 # running, open_ended
      expect(described_class::ProjectsFinished.call(projects)).to eq 3
    end

    it 'leaves out an archived project with no phases from both' do
      ids = described_class::ProjectsFinished.finished(projects).pluck(:id)
      expect(ids).not_to include(archived_without_phases.id)
    end

    it 'agrees with the "finished projects" lists on a set with no draft folders' do
      finder_count = ProjectsFinderService.new(projects, nil, filter_by: 'finished_and_archived').finished_or_archived.count
      expect(described_class::ProjectsFinished.call(projects)).to eq finder_count
    end

    it 'counts a finished project in a draft folder as finished, not open' do
      create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }, projects: [finished])

      expect(described_class::ProjectsFinished.call(projects)).to eq 3
      expect(described_class::ProjectsOpen.call(projects)).to eq 2
    end
  end
end
