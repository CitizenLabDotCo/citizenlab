# frozen_string_literal: true

require 'rails_helper'

# The platform cache key is the same in every example, so each one starts from an empty
# cache. Data that must not count sits in a draft project, which no visitor can see.
describe ImpactStatsService, :clear_cache do
  subject(:service) { described_class.new }

  def figures(**options)
    service.answer(scope_type: 'platform', **options)[:figures]
  end

  def hold_refresh_claim
    service.send(:claim_refresh, described_class.const_get(:Target).new('platform', nil, false))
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
      expect(figures(include_unlisted: true)[:events_held]).to eq 4
    end

    # Any other value would otherwise store the larger total under the default key.
    it 'counts only the listed projects unless include_unlisted is true' do
      expect(figures(include_unlisted: 'true')[:events_held]).to eq 2
      expect(figures[:events_held]).to eq 2
    end
  end

  describe 'one project, folder or space' do
    def scope_figures(scope_type, scope_id, **options)
      service.answer(scope_type: scope_type, scope_id: scope_id, **options)[:figures]
    end

    def held_event(project)
      create(:event, project: project, start_at: 3.days.ago, end_at: 2.days.ago)
    end

    let(:other) { create(:project) }

    before { held_event(other) }

    describe 'a project' do
      before { held_event(project) }

      it 'counts only that project' do
        expect(scope_figures('project', project.id)[:events_held]).to eq 1
      end

      it 'counts a link-only project asked for by id, without include_unlisted' do
        unlisted = create(:project, listed: false)
        in_draft_folder = create(:project)
        create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }, projects: [in_draft_folder])
        [unlisted, in_draft_folder].each { |link_only| held_event(link_only) }

        expect(scope_figures('project', unlisted.id)[:events_held]).to eq 1
        expect(scope_figures('project', in_draft_folder.id)[:events_held]).to eq 1
      end

      it 'gives one answer whatever include_unlisted says' do
        scope_figures('project', project.id)
        held_event(project)

        expect(scope_figures('project', project.id, include_unlisted: true)[:events_held]).to eq 1
      end

      it 'saves the answer under the id of the project found, however the id is written' do
        scope_figures('project', project.id)
        held_event(project)

        expect(scope_figures('project', project.id.upcase)[:events_held]).to eq 1
      end

      it 'keeps the answers of two projects, and of the platform, apart in the cache' do
        held_event(project)

        expect(scope_figures('project', project.id)[:events_held]).to eq 2
        expect(scope_figures('project', other.id)[:events_held]).to eq 1
        expect(figures[:events_held]).to eq 3
      end
    end

    describe 'a folder' do
      let(:folder) { create(:project_folder, projects: [project, closed, unlisted]) }
      let(:closed) { create(:private_admins_project) }
      let(:unlisted) { create(:project, listed: false) }

      before do
        [project, closed, unlisted].each { |in_folder| held_event(in_folder) }
        create(:project_folder, projects: [other])
      end

      it "counts the folder's listed projects that any visitor can see" do
        expect(scope_figures('folder', folder.id)[:events_held]).to eq 1
      end

      it 'adds its unlisted projects when asked' do
        expect(scope_figures('folder', folder.id, include_unlisted: true)[:events_held]).to eq 2
      end
    end

    describe 'a space' do
      let(:space) { create(:space) }

      before do
        SettingsService.new.activate_feature!('spaces')
        in_space = create(:project, space: space)
        in_folder = create(:project, space: space)
        create(:project_folder, space: space, projects: [in_folder])
        unlisted = create(:project, space: space, listed: false)
        [in_space, in_folder, unlisted, create(:project, :draft, space: space)].each { |in_scope| held_event(in_scope) }
      end

      it 'counts its listed projects that any visitor can see, including those in its folders' do
        expect(scope_figures('space', space.id)[:events_held]).to eq 2
      end

      it 'adds its link-only projects when asked' do
        expect(scope_figures('space', space.id, include_unlisted: true)[:events_held]).to eq 3
      end
    end

    describe 'a scope that is not found' do
      using RSpec::Parameterized::TableSyntax

      # Built in the example, as the records cannot be made where the table is read.
      where(:case_name, :scope_type, :scope_id) do
        'a draft project'                  | 'project' | -> { create(:project, :draft).id }
        'a project private to admins'      | 'project' | -> { create(:private_admins_project).id }
        'a project private to groups'      | 'project' | -> { create(:private_groups_project).id }
        'a hidden project'                 | 'project' | -> { create(:project, hidden: true).id }
        'an unknown project'               | 'project' | -> { SecureRandom.uuid }
        'a malformed project id'           | 'project' | -> { 'not-an-id' }
        'no project id'                    | 'project' | -> {}
        'several project ids'              | 'project' | -> { [create(:project).id] }
        'a draft folder'                   | 'folder'  | -> { create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }).id }
        'a folder of only closed projects' | 'folder'  | -> { create(:project_folder, projects: [create(:private_admins_project)]).id }
        'an unknown folder'                | 'folder'  | -> { SecureRandom.uuid }
        'no folder id'                     | 'folder'  | -> {}
        'a space with spaces off'          | 'space'   | -> { SettingsService.new.deactivate_feature!('spaces') && create(:space).id }
        'an unknown space'                 | 'space'   | -> { SecureRandom.uuid }
        'no space id'                      | 'space'   | -> {}
      end

      with_them do
        it 'raises RecordNotFound' do
          SettingsService.new.activate_feature!('spaces')
          id = instance_exec(&scope_id)

          expect { service.answer(scope_type: scope_type, scope_id: id) }.to raise_error(ActiveRecord::RecordNotFound)
        end
      end
    end

    describe 'a scope hidden after its answer was saved' do
      using RSpec::Parameterized::TableSyntax

      where(:case_name, :scope_type, :setup, :hide) do
        'a project made a draft' | 'project' | -> { project } | ->(scope) { scope.admin_publication.update!(publication_status: 'draft') }
        'a folder made a draft'  | 'folder'  | -> { create(:project_folder, projects: [project]) } | ->(scope) { scope.admin_publication.update!(publication_status: 'draft') }
        'a space with spaces switched off' | 'space' | -> { create(:space) } | ->(_scope) { SettingsService.new.deactivate_feature!('spaces') }
      end

      with_them do
        it 'is not found at once' do
          SettingsService.new.activate_feature!('spaces')
          scope = instance_exec(&setup)
          service.answer(scope_type: scope_type, scope_id: scope.id)
          instance_exec(scope, &hide)

          expect { service.answer(scope_type: scope_type, scope_id: scope.id) }.to raise_error(ActiveRecord::RecordNotFound)
        end
      end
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
    # Votes go through baskets, so the counters are the ones the platform keeps.
    def vote(phase, idea, votes: 1, submitted: true)
      basket = create(:basket, phase: phase, submitted_at: nil)
      create(:baskets_idea, basket: basket, idea: idea, votes: votes)
      basket.update!(submitted_at: Time.current) if submitted
      basket.update_counts!
    end

    def voting_phase(factory, project, ended: true, **attributes)
      dates = ended ? { start_at: 20.days.ago, end_at: 1.day.ago } : { start_at: 1.day.ago, end_at: 10.days.from_now }
      create(factory, project: project, **dates, **attributes)
    end

    it 'counts the votes of ended phases only, so no running total shows' do
      ended = voting_phase(:single_voting_phase, project)
      running = voting_phase(:single_voting_phase, project, ended: false)
      vote(ended, create(:idea, project: project, phases: [ended]))
      vote(running, create(:idea, project: project, phases: [running]))
      outside_phase = voting_phase(:single_voting_phase, outside)
      vote(outside_phase, create(:idea, project: outside, phases: [outside_phase]))

      expect(figures[:online_votes]).to eq 1
    end

    it 'counts the points given in multiple voting' do
      phase = voting_phase(:multiple_voting_phase, project)
      vote(phase, create(:idea, project: project, phases: [phase]), votes: 3)

      expect(figures[:online_votes]).to eq 3
    end

    it 'counts picks for budgeting, not the money allocated, and only submitted baskets' do
      phase = voting_phase(:budgeting_phase, project, voting_max_total: 100_000)
      idea = create(:idea, project: project, phases: [phase], budget: 50_000)
      2.times { vote(phase, idea, votes: 50_000) }
      vote(phase, idea, votes: 50_000, submitted: false)

      expect(phase.reload.votes_count).to eq 100_000
      expect(figures[:online_votes]).to eq 2
    end

    it 'counts offline votes from all phases' do
      ended = voting_phase(:budgeting_phase, project)
      running = voting_phase(:single_voting_phase, project, ended: false)
      create(:idea, project: project, phases: [ended], manual_votes_amount: 2)
      create(:idea, project: project, phases: [running], manual_votes_amount: 3)
      outside_phase = voting_phase(:single_voting_phase, outside)
      create(:idea, project: outside, phases: [outside_phase], manual_votes_amount: 13)

      expect(figures[:offline_votes]).to eq 5
    end

    it 'counts the offline votes of an idea in two voting phases once' do
      first = voting_phase(:single_voting_phase, project)
      second = voting_phase(:single_voting_phase, project, ended: false)
      create(:idea, project: project, phases: [first, second], manual_votes_amount: 4)
      [first, second].each(&:update_manual_votes_count!)

      expect(first.manual_votes_count + second.manual_votes_count).to eq 8
      expect(figures[:offline_votes]).to eq 4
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

    it 'counts archived projects, and published ones that ended or show a report' do
      expect(figures[:projects_finished]).to eq 4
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

      expect(figures(include_unlisted: true)).to include(projects_finished: 4, projects_open: 2)
    end
  end

  describe '#answer' do
    it 'returns every figure' do
      expect(figures.keys).to match_array(described_class::FIGURES)
    end

    it 'raises on an unknown or missing scope_type' do
      expect { service.answer(scope_type: 'galaxy') }.to raise_error(ArgumentError)
      expect { service.answer(scope_type: nil) }.to raise_error(ArgumentError)
    end

    it 'answers from the cache for five minutes' do
      create(:idea, project: project)
      figures
      create(:idea, project: project)

      expect(figures[:ideas]).to eq 1
      travel(5.minutes + 1.second) { expect(figures[:ideas]).to eq 2 }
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
      expect(figures(include_unlisted: true)[:ideas]).to eq 2
    end

    it 'says when the figures were calculated, and that they are not being refreshed' do
      calculated_at = freeze_time { service.answer(scope_type: 'platform')[:calculated_at] }

      travel(1.minute) do
        answer = service.answer(scope_type: 'platform')
        expect(answer[:calculated_at]).to eq calculated_at
        expect(answer[:refreshing]).to be false
      end
    end

    it 'raises when the calculation fails and there is no old answer to give' do
      allow(ProjectPolicy::Scope).to receive(:new).and_raise('calculation failed')

      expect { figures }.to raise_error('calculation failed')
    end

    it 'dates the figures from the start of the calculation' do
      allow(ProjectPolicy::Scope).to receive(:new).and_wrap_original do |original, *args|
        travel(10.seconds)
        original.call(*args)
      end

      started = Time.current
      expect(service.answer(scope_type: 'platform')[:calculated_at]).to be_within(1.second).of(started)
    end

    context 'when the saved answer is older than five minutes' do
      let(:start) { Time.current }

      before do
        create(:idea, project: project)
        travel_to(start) { figures }
        create(:idea, project: project)
      end

      it 'gives the old answer to requests that arrive while one request refreshes it' do
        calculations = 0
        allow(ProjectPolicy::Scope).to receive(:new).and_wrap_original do |original, *args|
          calculations += 1
          during_refresh = described_class.new.answer(scope_type: 'platform')
          expect(during_refresh[:figures][:ideas]).to eq 1
          expect(during_refresh[:refreshing]).to be true
          original.call(*args)
        end

        travel_to(start + 5.minutes + 1.second) do
          answer = service.answer(scope_type: 'platform')
          expect(answer[:figures][:ideas]).to eq 2
          expect(answer[:refreshing]).to be false
        end
        expect(calculations).to eq 1
      end

      it 'gives an answer up to a day old while a refresh is under way' do
        travel_to(start + 23.hours) do
          hold_refresh_claim
          expect(ProjectPolicy::Scope).not_to receive(:new)

          expect(figures[:ideas]).to eq 1
        end
      end

      it 'calculates again once the saved answer is more than a day old' do
        travel_to(start + 1.day + 1.second) do
          hold_refresh_claim

          expect(figures[:ideas]).to eq 2
        end
      end

      it 'gives the old answer when the refresh fails, and retries 30 seconds later' do
        allow(ErrorReporter).to receive(:report)
        calculations = 0
        allow(ProjectPolicy::Scope).to receive(:new).and_wrap_original do |original, *args|
          calculations += 1
          raise 'calculation failed' if calculations == 1

          original.call(*args)
        end

        travel_to(start + 6.minutes) do
          answer = service.answer(scope_type: 'platform')
          expect(answer[:figures][:ideas]).to eq 1
          expect(answer[:refreshing]).to be false
        end
        expect(ErrorReporter).to have_received(:report).with(an_object_having_attributes(message: 'calculation failed'))
        travel_to(start + 6.minutes + 29.seconds) { expect(figures[:ideas]).to eq 1 }
        expect(calculations).to eq 1
        travel_to(start + 6.minutes + 31.seconds) { expect(figures[:ideas]).to eq 2 }
      end
    end
  end
end
