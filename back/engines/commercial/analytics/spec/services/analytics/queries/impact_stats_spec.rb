# frozen_string_literal: true

require 'rails_helper'

# The platform cache key is the same in every example, so each one starts from an empty
# cache. Data that must not count sits in a draft project, which no visitor can see.
describe Analytics::Queries::ImpactStats, :clear_cache do
  subject(:query) { described_class.new(nil) }

  def figures(**props)
    query.run_query(scope_type: 'platform', **props)
  end

  let(:project) { create(:project) }
  let(:outside) { create(:project, :draft) }

  describe 'which projects count' do
    let!(:published) { create(:project) }
    let!(:archived) { create(:project, admin_publication_attributes: { publication_status: 'archived' }) }
    let!(:unlisted) { create(:project, listed: false) }
    let!(:in_draft_folder) { create(:project) }

    before do
      create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }, projects: [in_draft_folder])
      hidden_or_closed = [
        create(:project, :draft),
        create(:private_admins_project),
        create(:private_groups_project),
        create(:project, hidden: true)
      ]
      (hidden_or_closed + [published, archived, unlisted, in_draft_folder]).each do |project|
        create(:event, project: project, start_at: 3.days.ago, end_at: 2.days.ago)
      end
    end

    it 'counts the listed public projects, published or archived' do
      expect(figures[:events_held]).to eq 2
    end

    it 'adds the link-only projects when asked' do
      expect(figures(include_unlisted: 'true')[:events_held]).to eq 4
      expect(figures(include_unlisted: true)[:events_held]).to eq 4
    end

    it 'counts the listed projects when include_unlisted is "false"' do
      expect(figures(include_unlisted: 'false')[:events_held]).to eq 2
    end
  end

  describe 'participants' do
    before_all { Analytics::PopulateDimensionsService.populate_types }

    it 'counts distinct participants' do
      author = create(:user)
      idea = create(:idea, project: project, author: author)
      create(:comment, idea: idea, author: author)
      create(:comment, idea: idea)
      create(:idea, project: outside)

      expect(figures[:participants]).to eq 2
    end
  end

  describe 'inputs by type' do
    let(:proposals_project) { create(:single_phase_proposals_project) }
    let(:survey_project) { create(:single_phase_native_survey_project) }

    before do
      create(:idea, project: project)
      create(:idea, project: project, publication_status: 'draft')
      create(:common_ground_input, project: project, phase: create(:common_ground_phase, :ongoing, project: project))
      create(:proposal, project: proposals_project)
      create(:native_survey_response, project: survey_project)
      create(:idea, project: outside)
    end

    it 'counts published ideas and Common Ground inputs as ideas' do
      expect(figures[:ideas]).to eq 2
    end

    it 'counts published proposals' do
      expect(figures[:proposals]).to eq 1
    end

    it 'counts published survey responses, never as ideas' do
      expect(figures[:survey_responses]).to eq 1
    end
  end

  describe 'comments' do
    it 'sums the published comments' do
      idea = create(:idea, project: project)
      create_list(:comment, 2, idea: idea)
      create(:comment, idea: idea, publication_status: 'deleted')
      create(:comment, idea: create(:idea, project: outside))

      expect(figures[:comments]).to eq 2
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
      expect(figures[:online_votes]).to eq 5
    end

    it 'counts offline votes from all phases' do
      expect(figures[:offline_votes]).to eq 5
    end
  end

  describe 'events' do
    before do
      create(:event, project: project, start_at: 3.days.ago, end_at: 2.days.ago).update_columns(attendees_count: 4)
      create(:event, project: project, start_at: 2.days.from_now, end_at: 3.days.from_now).update_columns(attendees_count: 6)
      create(:event, project: outside, start_at: 3.days.ago, end_at: 2.days.ago).update_columns(attendees_count: 8)
    end

    it 'counts the events that have ended' do
      expect(figures[:events_held]).to eq 1
    end

    it 'sums the registrations for all events' do
      expect(figures[:event_registrations]).to eq 10
    end
  end

  describe 'statuses and official responses' do
    let(:proposals_project) { create(:single_phase_proposals_project) }
    let(:survey_project) { create(:single_phase_native_survey_project) }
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
      expect(figures[:inputs_by_status]).to eq('proposed' => 1, 'accepted' => 1, 'expired' => 1)
    end

    it 'counts the ideas and proposals with an official response' do
      expect(figures[:inputs_with_official_response]).to eq 2
    end
  end

  describe 'open and finished projects' do
    def project_with_phase(end_at:, status: 'published')
      create(:project, admin_publication_attributes: { publication_status: status }).tap do |project|
        create(:phase, project: project, start_at: 20.days.ago, end_at: end_at)
      end
    end

    let!(:finished) { project_with_phase(end_at: 1.day.ago) }

    before do
      project_with_phase(end_at: 10.days.from_now) # running
      project_with_phase(end_at: nil) # open-ended
      project_with_phase(end_at: 10.days.from_now, status: 'archived')
      create(:project, admin_publication_attributes: { publication_status: 'archived' }) # archived, no phases
      project_with_phase(end_at: 10.days.from_now).tap do |running_with_report|
        create(:report, :visible, phase: running_with_report.phases.first)
      end
      create(:phase, project: outside, start_at: 20.days.ago, end_at: 1.day.ago)
    end

    it 'counts archived projects with phases, and published ones that ended or show a report' do
      expect(figures[:projects_finished]).to eq 3
    end

    it 'counts the other published projects as open, so the two never overlap' do
      expect(figures[:projects_open]).to eq 2
    end

    it 'agrees with the "finished projects" lists' do
      visible = ProjectPolicy::Scope.new(nil, Project).resolve
      finder_count = ProjectsFinderService.new(visible, nil, filter_by: 'finished_and_archived').finished_or_archived.count

      expect(figures[:projects_finished]).to eq finder_count
    end

    it 'counts a finished project in a draft folder as finished, not open, when link-only projects count' do
      create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }, projects: [finished])

      expect(figures(include_unlisted: 'true')).to include(projects_finished: 3, projects_open: 2)
    end
  end

  describe '#run_query' do
    it 'returns every figure' do
      expect(figures.keys).to match_array(described_class::FIGURES)
    end

    it 'gives every caller the same answer' do
      create(:idea, project: project)
      admin_figures = described_class.new(create(:admin)).run_query(scope_type: 'platform', exclude_admins_and_moderators: true)
      Rails.cache.clear

      expect(query.run_query(scope_type: 'platform', exclude_admins_and_moderators: false)).to eq admin_figures
    end

    it 'raises on an unknown or missing scope_type' do
      expect { query.run_query(scope_type: 'galaxy') }.to raise_error(ArgumentError)
      expect { query.run_query }.to raise_error(ArgumentError)
    end

    it 'answers from the cache for a day' do
      create(:idea, project: project)
      figures
      create(:idea, project: project)

      expect(figures[:ideas]).to eq 1
      travel(1.day + 1.minute) { expect(figures[:ideas]).to eq 2 }
    end

    it 'does not query again once cached' do
      figures
      expect(ProjectPolicy::Scope).not_to receive(:new)

      figures
    end

    it 'keeps the two totals apart in the cache' do
      create(:idea, project: project)
      create(:idea, project: create(:project, listed: false))

      expect(figures[:ideas]).to eq 1
      expect(figures(include_unlisted: 'true')[:ideas]).to eq 2
    end
  end
end
