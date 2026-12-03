require 'rails_helper'

describe ProjectsFinderAdminService do
  def create_project(
    start_at: nil,
    end_at: nil,
    start_at2: nil,
    end_at2: nil,
    created_at: nil
  )
    project = if created_at
      create(:project, created_at: created_at)
    else
      create(:project)
    end

    create(
      :phase,
      start_at: start_at,
      end_at: end_at,
      project: project
    )

    if start_at2 && end_at2
      create(
        :phase,
        start_at: start_at2,
        end_at: end_at2,
        project: project
      )
    end

    project
  end

  describe 'self.filter_moderatable' do
    let!(:folder1) { create(:project_folder) }
    let!(:folder2) { create(:project_folder) }
    let!(:project_in_folder1) { create(:project, folder: folder1) }
    let!(:project_in_folder2) { create(:project, folder: folder2) }
    let!(:project_without_folder) { create(:project) }

    let!(:user) do
      create(:user, roles: [
        { 'type' => 'project_moderator', project_id: project_without_folder.id },
        { 'type' => 'project_folder_moderator', project_folder_id: folder1.id }
      ])
    end

    it 'returns all projects for admin user' do
      admin_user = create(:admin)
      result = described_class.filter_moderatable(Project.all, admin_user)
      expect(result.pluck(:id)).to contain_exactly(project_in_folder1.id, project_in_folder2.id, project_without_folder.id)
    end

    it 'returns projects user can moderate if not admin' do
      result = described_class.filter_moderatable(Project.all, user)
      expect(result.pluck(:id)).to contain_exactly(project_without_folder.id, project_in_folder1.id)
    end

    it 'returns empty scope if there is no user' do
      result = described_class.filter_moderatable(Project.all, nil)
      expect(result.count).to eq 0
    end
  end

  describe 'self.filter_status' do
    let!(:draft_project) do
      project = create(:project)
      admin_publication = AdminPublication.find_by(publication_id: project.id)
      admin_publication.update!(publication_status: 'draft')
      project
    end
    let!(:published_project) do
      project = create(:project)
      admin_publication = AdminPublication.find_by(publication_id: project.id)
      admin_publication.update!(publication_status: 'published')
      project
    end
    let!(:archived_project) do
      project = create(:project)
      admin_publication = AdminPublication.find_by(publication_id: project.id)
      admin_publication.update!(publication_status: 'archived')
      project
    end

    it 'filters by status' do
      result = described_class.filter_status(Project.all, { status: %w[published archived] })
      expect(result.pluck(:id).sort).to eq([published_project.id, archived_project.id].sort)
    end

    it 'returns all projects when no status specified' do
      result = described_class.filter_status(Project.all, {})
      expect(result.pluck(:id).sort).to match_array([draft_project.id, published_project.id, archived_project.id].sort)
    end
  end

  describe 'self.filter_review_state' do
    let!(:regular_project) { create(:project) }
    let!(:pending_review_draft_project) do
      project = create(:project)
      admin_publication = AdminPublication.find_by(publication_id: project.id)
      admin_publication.update!(publication_status: 'draft')
      create(:project_review, project: project)
      project
    end
    let!(:pending_review_published_project) do
      project = create(:project)
      admin_publication = AdminPublication.find_by(publication_id: project.id)
      admin_publication.update!(publication_status: 'published')
      create(:project_review, project: project)
      project
    end
    let!(:approved_project) do
      project = create(:project)
      create(:project_review, project: project, approved_at: Time.zone.now)
      project
    end

    it 'returns all projects when no review_state specified' do
      result = described_class.filter_review_state(Project.all, {})
      expect(result.pluck(:id).sort).to match_array([
        regular_project.id,
        pending_review_draft_project.id,
        pending_review_published_project.id,
        approved_project.id
      ].sort)
    end

    it 'filters by review_state = pending (only includes draft projects)' do
      result = described_class.filter_review_state(Project.all, { review_state: 'pending' })
      expect(result.pluck(:id)).to eq([pending_review_draft_project.id])
    end

    it 'filters by review_state = approved' do
      result = described_class.filter_review_state(Project.all, { review_state: 'approved' })
      expect(result.pluck(:id)).to eq([approved_project.id])
    end
  end

  describe 'self.filter_project_manager' do
    let!(:p1) { create(:project) }
    let!(:p2) { create(:project) }
    let!(:p3) { create(:project) }

    let!(:user1) { create(:user, roles: [{ 'type' => 'project_moderator', project_id: p1.id }]) }
    let!(:user2) { create(:user, roles: [{ 'type' => 'project_moderator', project_id: p2.id }]) }

    it 'returns projects managed by specified users' do
      result = described_class.filter_project_manager(Project.all, { managers: [user1.id] })
      expect(result.pluck(:id)).to eq([p1.id])
    end

    it 'returns all projects when no managers specified' do
      result = described_class.filter_project_manager(Project.all, {})
      expect(result.pluck(:id)).to contain_exactly(p1.id, p2.id, p3.id)
    end
  end

  describe 'self.search' do
    let!(:p1) { create(:project, title_multiloc: { 'en' => 'Test Project 1' }) }
    let!(:p2) { create(:project, title_multiloc: { 'en' => 'Another Project' }) }
    let!(:p3) { create(:project, title_multiloc: { 'en' => 'Test Project 2' }) }

    it 'filters projects by search term' do
      result = described_class.search(Project.all, { search: 'Test' })
      expect(result.pluck(:id)).to match_array([p1, p3].pluck(:id))
    end

    it 'returns all projects when search term is empty' do
      result = described_class.search(Project.all, {})
      expect(result.pluck(:id)).to match_array([p1, p2, p3].pluck(:id))
    end
  end

  describe '.filter_start_date' do
    let(:base_date) { Date.new(2024, 6, 15) }
    let!(:p1) { create_project(start_at: base_date - 5, end_at: base_date + 5) }
    let!(:p2) { create_project(start_at: base_date - 10, end_at: base_date - 5) }
    let!(:p3) { create_project(start_at: base_date + 5, end_at: base_date + 10) }
    let!(:p4) { create_project(start_at: base_date + 2) }
    let!(:p5) do
      create_project(
        start_at: base_date - 50, end_at: base_date - 5,
        start_at2: base_date - 4, end_at2: base_date + 3
      )
    end

    it 'filters projects by start date' do
      result = described_class.filter_start_date(Project, {
        min_start_date: base_date - 5,
        max_start_date: base_date + 2
      })

      expect(result).to contain_exactly(p1, p4)
    end

    it 'returns all projects when range is empty' do
      result = described_class.filter_start_date(Project.all, { min_start_date: nil, max_start_date: nil })
      expect(result.pluck(:id).sort).to contain_exactly(p1.id, p2.id, p3.id, p4.id, p5.id)
    end
  end

  describe 'self.filter_participation_states' do
    # Project that has not started yet
    let!(:not_started_project) { create(:phase, start_at: 10.days.from_now).project }

    # Project with current data collection phase
    let!(:collecting_data_project) do
      create(:project).tap do |project|
        p1 = create(:information_phase, start_at: 20.days.ago, end_at: 10.days.ago, project:)
        create(:ideation_phase, start_at: p1.end_at, end_at: 10.days.from_now, project:)
      end
    end

    # Project with current information phase
    let!(:information_phase_project) do
      create(:project).tap do |project|
        past_phase = create(:ideation_phase, start_at: 20.days.ago, end_at: 10.days.ago, project:)
        current_phase = create(:information_phase, start_at: past_phase.end_at, end_at: 10.days.from_now, project:)
        create(:ideation_phase, start_at: current_phase.end_at, project:)
      end
    end

    # Project that is completely in the past
    let!(:past_project) { create(:phase, start_at: 30.days.ago, end_at: 20.days.ago).project }

    # Project that has a gap between phases, and right now we're in the gap
    let!(:gap_project) do
      create(:project).tap do |project|
        create(:phase, start_at: 30.days.ago, end_at: 20.days.ago, project:)
        create(:phase, start_at: 10.days.from_now, end_at: 20.days.from_now, project:)
      end
    end

    # Project without any phases
    let!(:project_without_phases) { create(:project) }

    it 'returns all projects when no participation states specified' do
      result = described_class.filter_participation_states(Project.all, {})
      expect(result.pluck(:id).sort).to match_array([
        not_started_project.id,
        collecting_data_project.id,
        information_phase_project.id,
        past_project.id,
        gap_project.id,
        project_without_phases.id
      ].sort)
    end

    it 'returns not_started projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['not_started'] })
      expect(result.pluck(:id).sort).to match_array([not_started_project.id, project_without_phases.id].sort)
    end

    it 'includes projects without phases when filtering for not_started projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['not_started'] })
      expect(result.pluck(:id)).to include(project_without_phases.id)
    end

    it 'returns collecting_data projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['collecting_data'] })
      expect(result.pluck(:id)).to eq([collecting_data_project.id])
    end

    it 'returns informing projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['informing'] })
      expect(result.pluck(:id)).to eq([information_phase_project.id])
    end

    it 'returns past projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['past'] })
      expect(result.pluck(:id)).to eq([past_project.id])
    end

    it 'excludes projects without phases when filtering for past projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['past'] })
      expect(result.pluck(:id)).not_to include(project_without_phases.id)
    end

    it 'returns collecting_data and past projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: %w[collecting_data past] })
      expect(result.pluck(:id).sort).to match_array([collecting_data_project.id, past_project.id].sort)
    end

    it 'returns not_started, collecting_data, informing and past projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: %w[not_started collecting_data informing past] })
      expect(result.pluck(:id).sort).to match_array([not_started_project.id, project_without_phases.id, collecting_data_project.id, information_phase_project.id, past_project.id].sort)
    end

    it 'returns starting_soon projects, including one between two phases' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['starting_soon'] })
      expect(result.pluck(:id)).to contain_exactly(not_started_project.id, gap_project.id)
    end

    it 'returns no_phases projects' do
      result = described_class.filter_participation_states(Project.all, { participation_states: ['no_phases'] })
      expect(result.pluck(:id)).to eq([project_without_phases.id])
    end
  end

  describe 'self.filter_by_folder_ids' do
    let!(:folder1) { create(:project_folder) }
    let!(:folder2) { create(:project_folder) }
    let!(:project_in_folder1) { create(:project, folder: folder1) }
    let!(:project_in_folder2) { create(:project, folder: folder2) }
    let!(:project_without_folder) { create(:project) }

    it 'returns projects in the specified folder' do
      result = described_class.filter_by_folder_ids(Project.all, { folder_ids: [folder1.id] })
      expect(result.pluck(:id)).to contain_exactly(project_in_folder1.id)
    end

    it 'returns projects in any of the specified folders' do
      result = described_class.filter_by_folder_ids(Project.all, { folder_ids: [folder1.id, folder2.id] })
      expect(result.pluck(:id)).to contain_exactly(project_in_folder1.id, project_in_folder2.id)
    end

    it 'returns all projects if folder_ids is blank' do
      result = described_class.filter_by_folder_ids(Project.all, { folder_ids: [] })
      expect(result.pluck(:id)).to include(project_in_folder1.id, project_in_folder2.id, project_without_folder.id)
    end
  end

  describe 'self.filter_participation_methods' do
    let!(:project_ideation) { create(:ideation_phase, start_at: 10.days.ago, end_at: 10.days.from_now).project }
    let!(:project_voting) { create(:single_voting_phase, start_at: 10.days.ago, end_at: 10.days.from_now).project }
    let!(:project_information) { create(:information_phase, start_at: 10.days.ago, end_at: 10.days.from_now).project }
    let!(:project_ideation_future) { create(:ideation_phase, start_at: 10.days.from_now, end_at: 20.days.from_now).project }
    let!(:project_ideation_past) { create(:ideation_phase, start_at: 20.days.ago, end_at: 10.days.ago).project }

    # A project whose current phase is information, but which also has a past
    # voting phase and a future ideation phase.
    let!(:project_multi_phase) do
      project = create(:information_phase, start_at: 10.days.ago, end_at: 10.days.from_now).project
      create(:single_voting_phase, project: project, start_at: 20.days.ago, end_at: 11.days.ago)
      create(:ideation_phase, project: project, start_at: 11.days.from_now, end_at: 20.days.from_now)
      project
    end

    it 'returns all projects when no participation_methods specified' do
      result = described_class.filter_participation_methods(Project.all, {})
      expect(result.pluck(:id)).to contain_exactly(
        project_ideation.id, project_voting.id, project_information.id,
        project_ideation_future.id, project_ideation_past.id, project_multi_phase.id
      )
    end

    it 'filters projects by a single participation method' do
      result = described_class.filter_participation_methods(Project.all, { participation_methods: ['ideation'] })
      expect(result.pluck(:id)).to contain_exactly(project_ideation.id, project_ideation_future.id, project_ideation_past.id, project_multi_phase.id)
    end

    it 'filters projects by multiple participation methods' do
      result = described_class.filter_participation_methods(Project.all, { participation_methods: %w[ideation voting] })
      expect(result.pluck(:id)).to contain_exactly(
        project_ideation.id, project_voting.id, project_ideation_future.id,
        project_ideation_past.id, project_multi_phase.id
      )
    end

    it 'matches on phases that are not current' do
      result = described_class.filter_participation_methods(Project.all, { participation_methods: ['voting'] })
      expect(result.pluck(:id)).to contain_exactly(project_voting.id, project_multi_phase.id)
    end

    it 'returns each matching project only once when several of its phases match' do
      result = described_class.filter_participation_methods(Project.all, { participation_methods: %w[information voting] })
      expect(result.pluck(:id)).to contain_exactly(project_information.id, project_voting.id, project_multi_phase.id)
    end

    it 'excludes projects without phases' do
      project_without_phases = create(:project)
      result = described_class.filter_participation_methods(Project.all, { participation_methods: ['ideation'] })
      expect(result.pluck(:id)).not_to include(project_without_phases.id)
    end
  end

  describe 'self.sort_alphabetically' do
    let!(:p3) { create(:project, title_multiloc: { 'en' => 'Gamma Project' }) }
    let!(:p1) { create(:project, title_multiloc: { 'en' => 'Alpha Project' }) }
    let!(:p2) { create(:project, title_multiloc: { 'en' => 'Beta Project' }) }

    it 'sorts projects alphabetically by title' do
      result = described_class.sort_alphabetically(Project.all, { locale: 'en', sort: 'alphabetically_asc' })
      expect(result.pluck(:id)).to eq([p1.id, p2.id, p3.id])
    end

    it 'sorts projects in reverse alphabetical order' do
      result = described_class.sort_alphabetically(Project.all, { locale: 'en', sort: 'alphabetically_desc' })
      expect(result.pluck(:id)).to eq([p3.id, p2.id, p1.id])
    end

    it 'falls back to en when the locale is not configured on the tenant' do
      expect(AppConfiguration.instance.settings('core', 'locales')).not_to include('zz')

      result = described_class.sort_alphabetically(Project.all, { locale: 'zz', sort: 'alphabetically_asc' })

      expect(result.pluck(:id)).to eq([p1.id, p2.id, p3.id])
    end

    it 'still sorts on a configured non-default locale' do
      # The whitelist must not break locales the tenant legitimately uses.
      locale = (AppConfiguration.instance.settings('core', 'locales') - ['en']).first
      # Deliberately ordered the other way round in en, so sorting on the other
      # locale is what produces the expectation below.
      other1 = create(:project, title_multiloc: { 'en' => 'Zeta', locale => 'Aap' })
      other2 = create(:project, title_multiloc: { 'en' => 'Alpha B', locale => 'Zebra' })

      result = described_class.sort_alphabetically(
        Project.where(id: [other1.id, other2.id]),
        { locale: locale, sort: 'alphabetically_asc' }
      )

      expect(result.pluck(:id)).to eq([other1.id, other2.id])
    end

    # The ORDER BY is built with Arel.sql, which opts out of ActiveRecord's
    # protection against raw SQL in `order`, and params[:locale] reaches it
    # straight from the query string. These cover the sanitising.
    context 'when params[:locale] carries a SQL injection payload' do
      # Interpolated verbatim, this closes the string literal and appends its
      # own ordering; the trailing -- swallows the rest of the clause.
      let(:reordering_payload) { "zz' , projects.title_multiloc->>'en' DESC --" }

      it 'does not let the payload take over the ORDER BY' do
        result = described_class.sort_alphabetically(
          Project.all, { locale: reordering_payload, sort: 'alphabetically_asc' }
        )

        expect(result.pluck(:id)).to eq([p1.id, p2.id, p3.id])
        # The order the payload would have produced.
        expect(result.pluck(:id)).not_to eq([p3.id, p2.id, p1.id])
      end

      it 'does not emit the payload into the generated SQL' do
        sql = described_class.sort_alphabetically(
          Project.all, { locale: reordering_payload, sort: 'alphabetically_asc' }
        ).to_sql

        expect(sql).not_to include('DESC --')
        expect(sql).to include("->>'en'")
      end

      it 'does not break on a locale containing a single quote' do
        # Interpolated verbatim, this leaves an unterminated string literal and
        # the query fails to parse.
        expect do
          described_class.sort_alphabetically(
            Project.all, { locale: "en'", sort: 'alphabetically_asc' }
          ).load
        end.not_to raise_error
      end

      it 'does not let the payload reach the query planner' do
        # Syntactically valid, so it gets past the parser; it only fails once
        # the planner resolves identifiers. Treated as a literal it is inert.
        expect do
          described_class.sort_alphabetically(
            Project.all, { locale: "zz' , projects.no_such_column --" }
          ).load
        end.not_to raise_error
      end
    end
  end

  describe 'self.sort_by_participation' do
    before_all do
      Analytics::PopulateDimensionsService.populate_types
    end

    let!(:p1) { create(:project, title_multiloc: { 'en' => 'Project 1' }) }
    let!(:p2) { create(:project, title_multiloc: { 'en' => 'Project 2' }) }
    let!(:p3) { create(:project, title_multiloc: { 'en' => 'Project 3' }) }
    let!(:p4) { create(:project, title_multiloc: { 'en' => 'Project 4' }) }

    before do
      create_list(:idea, 5, project: p1)
      create_list(:idea, 10, project: p2)
      create_list(:idea, 2, project: p3)
    end

    it 'sorts projects by participation count in ascending order' do
      result = described_class.sort_by_participation(Project.all, { sort: 'participation_asc' })
      expect(result.pluck(:id)).to eq([p4.id, p3.id, p1.id, p2.id])
    end

    it 'sorts projects by participation count in descending order' do
      result = described_class.sort_by_participation(Project.all, { sort: 'participation_desc' })
      expect(result.pluck(:id)).to eq([p2.id, p1.id, p3.id, p4.id])
    end

    it 'handles multiple participation types correctly' do
      idea = create(:idea, project: p3)
      create_list(:comment, 3, idea: idea)
      create_list(:reaction, 2, reactable: idea)

      result = described_class.sort_by_participation(Project.all, { sort: 'participation_desc' })
      # p3 now has: 2 ideas + 1 new idea + 3 comments + 2 reactions = 8 participations
      # p2 has 10, p3 has 8, p1 has 5, p4 has 0
      expect(result.pluck(:id)).to eq([p2.id, p3.id, p1.id, p4.id])
    end

    it 'works with pre-filtered scopes that have joins' do
      pre_filtered_scope = Project
        .joins(:admin_publication)
        .where(admin_publication: { publication_status: 'published' })

      result = described_class.execute(
        pre_filtered_scope,
        { sort: 'participation_desc' },
        current_user: create(:admin)
      )

      # Force the query to actually run
      expect { result.to_a }.not_to raise_error(ActiveRecord::StatementInvalid)
      expect(result.to_a).to be_an(Array)
    end
  end

  describe 'self.filter_visibility' do
    let!(:public_project) { create(:project, visible_to: 'public') }
    let!(:groups_project) { create(:project, visible_to: 'groups') }
    let!(:admins_project) { create(:project, visible_to: 'admins') }
    let!(:listed_project) { create(:project, visible_to: 'public', listed: true) }
    let!(:unlisted_project) { create(:project, visible_to: 'public', listed: false) }

    let(:test_projects) { Project.where(id: [public_project.id, groups_project.id, admins_project.id, listed_project.id, unlisted_project.id]) }

    it 'returns all projects when no visibility filter is applied' do
      result = described_class.filter_visibility(test_projects, {})
      expect(result.pluck(:id).sort).to match_array([
        public_project.id,
        groups_project.id,
        admins_project.id,
        listed_project.id,
        unlisted_project.id
      ].sort)
    end

    it 'filters projects by public visibility' do
      result = described_class.filter_visibility(test_projects, { visibility: ['public'] })
      # Only projects with visible_to: 'public' should be returned
      # This includes both public_project and listed_project since both have visible_to: 'public'
      # Also includes unlisted_project since it has visible_to: 'public' (even though listed: false)
      expected_ids = [public_project.id, listed_project.id, unlisted_project.id].sort
      actual_ids = result.pluck(:id).sort
      expect(actual_ids).to match_array(expected_ids)
    end

    it 'filters projects by groups visibility' do
      result = described_class.filter_visibility(test_projects, { visibility: ['groups'] })
      expect(result.pluck(:id)).to eq([groups_project.id])
    end

    it 'filters projects by admins visibility' do
      result = described_class.filter_visibility(test_projects, { visibility: ['admins'] })
      expect(result.pluck(:id)).to eq([admins_project.id])
    end

    it 'filters projects by multiple visibility types' do
      result = described_class.filter_visibility(test_projects, { visibility: %w[public groups] })
      # Projects with visible_to: 'public' OR visible_to: 'groups' should be returned
      # This includes public_project, groups_project, listed_project, and unlisted_project
      expected_ids = [public_project.id, groups_project.id, listed_project.id, unlisted_project.id].sort
      actual_ids = result.pluck(:id).sort
      expect(actual_ids).to match_array(expected_ids)
    end

    it 'filters projects by all visibility types' do
      result = described_class.filter_visibility(test_projects, { visibility: %w[public groups admins] })
      expect(result.pluck(:id).sort).to match_array([public_project.id, groups_project.id, admins_project.id, listed_project.id, unlisted_project.id].sort)
    end
  end

  describe 'self.filter_discoverability' do
    let!(:public_project) { create(:project, visible_to: 'public', listed: true) }
    let!(:hidden_project) { create(:project, visible_to: 'public', listed: false) }
    let!(:groups_project) { create(:project, visible_to: 'groups', listed: true) }
    let!(:groups_hidden_project) { create(:project, visible_to: 'groups', listed: false) }

    let(:test_projects) { Project.where(id: [public_project.id, hidden_project.id, groups_project.id, groups_hidden_project.id]) }

    it 'returns all projects when no discoverability filter is applied' do
      result = described_class.filter_discoverability(test_projects, {})
      expect(result.pluck(:id).sort).to match_array([
        public_project.id,
        hidden_project.id,
        groups_project.id,
        groups_hidden_project.id
      ].sort)
    end

    it 'filters projects by listed discoverability' do
      result = described_class.filter_discoverability(test_projects, { discoverability: ['listed'] })
      # Only projects with listed: true should be returned
      expected_ids = [public_project.id, groups_project.id].sort
      actual_ids = result.pluck(:id).sort
      expect(actual_ids).to match_array(expected_ids)
    end

    it 'filters projects by unlisted discoverability' do
      result = described_class.filter_discoverability(test_projects, { discoverability: ['unlisted'] })
      # Only projects with listed: false should be returned
      expected_ids = [hidden_project.id, groups_hidden_project.id].sort
      actual_ids = result.pluck(:id).sort
      expect(actual_ids).to match_array(expected_ids)
    end

    it 'filters projects by multiple discoverability types' do
      result = described_class.filter_discoverability(test_projects, { discoverability: %w[listed unlisted] })
      # Projects with listed: true OR listed: false should be returned
      # This includes all projects
      expected_ids = [public_project.id, hidden_project.id, groups_project.id, groups_hidden_project.id].sort
      actual_ids = result.pluck(:id).sort
      expect(actual_ids).to match_array(expected_ids)
    end

    it 'returns all projects for invalid discoverability value' do
      result = described_class.filter_discoverability(test_projects, { discoverability: ['invalid'] })
      expect(result.pluck(:id).sort).to match_array([
        public_project.id,
        hidden_project.id,
        groups_project.id,
        groups_hidden_project.id
      ].sort)
    end
  end

  describe 'self.execute' do
    describe 'sort: recently_viewed' do
      let!(:user) { create(:admin) }
      let!(:p1) do
        create_project(start_at: 40.days.ago, end_at: 5.days.ago).tap do |project|
          create_session(project, 20.days.ago)
        end
      end
      let!(:p2) do
        create_project(start_at: 30.days.ago, end_at: 30.days.from_now).tap do |project|
          create_session(project, 30.days.ago)
          create_session(project, 10.days.ago)
        end
      end
      let!(:p3) do
        create_project(start_at: 30.days.ago, end_at: 30.days.from_now).tap do |project|
          create_session(project, 5.days.ago)
        end
      end
      let!(:p4) do
        create_project(start_at: 30.days.ago, end_at: 30.days.from_now).tap do |_project|
          session = create(:session, created_at: 4.days.ago, user_id: create(:user).id)
          create(:pageview, session_id: session.id, path: '/en/', created_at: session.created_at)
        end
      end

      def create_session(project, created_at)
        session = create(:session, created_at: created_at, user_id: user.id)
        create(
          :pageview,
          session_id: session.id,
          path: "/en/admin/projects/#{project.id}/phases/741874e2-994f-4cfc-adf9-9b83e7f62ae0",
          created_at: created_at
        )
      end

      it 'sorts by recently viewed by you' do
        result = described_class.execute(
          Project.all,
          { sort: 'recently_viewed' },
          current_user: user
        )
        expect(result.pluck(:id)).to eq([p3, p2, p1, p4].pluck(:id))
      end

      it 'filters overlapping period' do
        min_start_date = 35.days.ago

        result = described_class.execute(
          Project.all,
          { sort: 'recently_viewed', min_start_date: min_start_date, max_start_date: nil },
          current_user: user
        )

        expect(result.pluck(:id)).to eq([p3, p2, p4].pluck(:id))
      end
    end

    describe 'sort: phase_starting_or_ending_soon' do
      let!(:p1) { create_project(start_at: '2020-01-01', end_at: '2021-01-01', created_at: '2019-01-01') }
      let!(:p2) { create_project(start_at: '2020-02-01', end_at: nil, created_at: '2019-02-01') }
      let!(:p3) do
        create_project(
          start_at: '2020-02-03', end_at: '2023-04-01',
          start_at2: '2023-04-01', end_at2: 21.days.from_now
        )
      end
      let!(:p4) { create_project(start_at: '2020-04-01', end_at: 100.days.from_now) }
      let!(:p5) { create_project(start_at: 5.days.from_now, end_at: 25.days.from_now) }
      let!(:p6) { create_project(start_at: 4.days.from_now, end_at: 50.days.from_now) }
      let!(:p7) { create_project(start_at: 8.days.from_now, end_at: nil) }
      let!(:p8) { create_project(start_at: 60.days.from_now, end_at: 90.days.from_now) }

      it 'sorts projects by phases starting or ending soon' do
        result = described_class.execute(
          Project.all,
          { sort: 'phase_starting_or_ending_soon' },
          current_user: create(:admin)
        )

        expect(result.pluck(:id)).to eq([
          # p2 should come before p1, even though its creation
          # date is after, because p2 has an open-ended phase
          p6, p5, p7, p3, p8, p4, p2, p1
        ].pluck(:id))
      end

      it 'filters overlapping period' do
        min_start_date = Date.current

        result = described_class.execute(
          Project.all,
          { sort: 'phase_starting_or_ending_soon', min_start_date: min_start_date, end_at: nil },
          current_user: create(:admin)
        )

        expect(result.pluck(:id)).to eq([p6, p5, p7, p8].pluck(:id))
      end
    end

    describe 'with excluded_project_ids' do
      let!(:project1) { create(:project) }
      let!(:project2) { create(:project) }
      let!(:project3) { create(:project) }
      let(:admin_user) { create(:admin) }

      it 'excludes projects by their project IDs' do
        result = described_class.execute(
          Project.all,
          { excluded_project_ids: [project1.id] },
          current_user: admin_user
        )

        expect(result.pluck(:id)).to contain_exactly(project2.id, project3.id)
      end

      it 'returns all projects when excluded_project_ids is empty' do
        result = described_class.execute(
          Project.all,
          { excluded_project_ids: [] },
          current_user: admin_user
        )

        expect(result.pluck(:id)).to contain_exactly(project1.id, project2.id, project3.id)
      end
    end

    describe 'with excluded_folder_ids' do
      let!(:folder) { create(:project_folder) }
      let!(:project_in_folder) { create(:project, folder: folder) }
      let!(:project_outside_folder) { create(:project) }
      let(:admin_user) { create(:admin) }

      it 'excludes projects within excluded folders' do
        result = described_class.execute(
          Project.all,
          { excluded_folder_ids: [folder.id] },
          current_user: admin_user
        )

        expect(result.pluck(:id)).to contain_exactly(project_outside_folder.id)
      end

      it 'returns all projects when excluded_folder_ids is empty' do
        result = described_class.execute(
          Project.all,
          { excluded_folder_ids: [] },
          current_user: admin_user
        )

        expect(result.pluck(:id)).to contain_exactly(project_in_folder.id, project_outside_folder.id)
      end
    end
  end

  describe 'display statuses' do
    def project_with_status(status, approved_at: nil, review: false)
      create(:project).tap do |project|
        project.admin_publication.update!(publication_status: status)
        create(:project_review, project:, approved_at:) if review
      end
    end

    let!(:published) { project_with_status('published') }
    let!(:pending) { project_with_status('draft', review: true) }
    let!(:draft) { project_with_status('draft') }
    let!(:approved_draft) { project_with_status('draft', review: true, approved_at: Time.zone.now) }
    let!(:archived) { project_with_status('archived') }

    describe 'self.filter_display_status' do
      where(:statuses, :expected) do
        [
          [%w[published], %i[published]],
          [%w[pending], %i[pending]],
          [%w[draft], %i[draft approved_draft]],
          [%w[archived], %i[archived]],
          [%w[published pending], %i[published pending]],
          [%w[pending draft], %i[pending draft approved_draft]],
          [[], %i[published pending draft approved_draft archived]]
        ]
      end

      with_them do
        it 'returns the projects with the selected statuses' do
          result = described_class.filter_display_status(Project.all, { display_status: statuses })
          expect(result.pluck(:id)).to match_array(expected.map { |name| send(name).id })
        end
      end
    end

    describe 'sort: status' do
      # Drafts tie on status, so they keep their creation order.
      it 'orders published, pending approval, draft, archived' do
        result = described_class.execute(Project.all, { sort: 'status_asc' }, current_user: create(:admin))
        expect(result.pluck(:id)).to eq([published, pending, draft, approved_draft, archived].map(&:id))
      end

      it 'reverses the order' do
        result = described_class.execute(Project.all, { sort: 'status_desc' }, current_user: create(:admin))
        expect(result.pluck(:id)).to eq([archived, draft, approved_draft, pending, published].map(&:id))
      end
    end
  end

  describe 'self.filter_top_level' do
    let!(:space1) { create(:space) }
    let!(:space2) { create(:space) }
    let!(:folder_in_space1) { create(:project_folder, space: space1) }
    let!(:folder_without_space) { create(:project_folder) }
    let!(:in_folder_in_space1) { create(:project, space: space1, folder: folder_in_space1) }
    let!(:loose_in_space1) { create(:project, space: space1) }
    let!(:in_space2) { create(:project, space: space2) }
    let!(:in_folder_without_space) { create(:project, folder: folder_without_space) }
    let!(:loose) { create(:project) }

    let(:users) do
      {
        admin: create(:admin),
        space_moderator: create(:space_moderator, spaces: [space1]),
        space_moderator_with_projects: create(:space_moderator, spaces: [space1]).tap do |user|
          user.add_role('project_moderator', project_id: in_space2.id)
          user.add_role('project_moderator', project_id: loose.id)
          user.save!
        end,
        folder_moderator: create(:project_folder_moderator, project_folders: [folder_in_space1]).tap do |user|
          user.add_role('project_moderator', project_id: in_space2.id)
          user.save!
        end,
        project_moderator: create(:project_moderator, projects: [in_folder_in_space1])
      }
    end

    where(:role, :spaces_enabled, :level, :expected) do
      [
        [:admin, true, nil, %i[loose]],
        [:admin, true, :space1, %i[loose_in_space1]],
        [:admin, false, nil, %i[loose_in_space1 in_space2 loose]],
        [:space_moderator, true, nil, []],
        [:space_moderator, true, :space1, %i[loose_in_space1]],
        [:space_moderator_with_projects, true, nil, %i[in_space2 loose]],
        [:folder_moderator, true, nil, %i[in_space2]],
        [:project_moderator, true, nil, %i[in_folder_in_space1]]
      ]
    end

    with_them do
      before do
        if spaces_enabled
          SettingsService.new.activate_feature!('spaces')
        else
          SettingsService.new.deactivate_feature!('spaces')
        end
      end

      it 'returns the projects at the top of the level' do
        params = { top_level: 'true', space_ids: level && [send(level).id] }.compact
        result = described_class.execute(Project.all, params, current_user: users[role])
        expect(result.pluck(:id)).to match_array(expected.map { |name| send(name).id })
      end
    end

    it 'keeps all projects without the top_level param' do
      result = described_class.execute(Project.all, {}, current_user: users[:admin])
      expect(result.count).to eq 5
    end
  end

  describe 'sorting by column value' do
    let(:admin) { create(:admin) }

    let!(:active) do
      create(:project, created_at: 4.days.ago).tap do |project|
        create(:phase, project:, start_at: 5.days.ago, end_at: 5.days.from_now)
      end
    end
    let!(:upcoming) do
      create(:project, created_at: 3.days.ago).tap do |project|
        create(:volunteering_phase, project:, start_at: 10.days.from_now, end_at: 20.days.from_now)
      end
    end
    let!(:without_phases) { create(:project, created_at: 2.days.ago) }
    let!(:ended) do
      create(:project, created_at: 1.day.ago).tap do |project|
        create(:information_phase, project:, start_at: 30.days.ago, end_at: 20.days.ago)
      end
    end

    def sorted(sort)
      described_class.execute(Project.all, { sort: }, current_user: admin).pluck(:id)
    end

    where(:sort, :expected) do
      [
        ['phase_asc', %i[active upcoming without_phases ended]],
        ['phase_desc', %i[ended without_phases upcoming active]],
        ['participation_method_asc', %i[active ended upcoming without_phases]],
        ['participation_method_desc', %i[upcoming ended active without_phases]],
        ['start_date_asc', %i[ended active upcoming without_phases]],
        ['start_date_desc', %i[upcoming active ended without_phases]],
        ['end_date_asc', %i[ended active upcoming without_phases]],
        ['end_date_desc', %i[upcoming active ended without_phases]]
      ]
    end

    with_them do
      it 'orders by the column, with projects without a value last' do
        expect(sorted(sort)).to eq(expected.map { |name| send(name).id })
      end
    end

    it 'gives an open-ended project no end date' do
      open_ended = create(:project).tap { |project| create(:phase, project:, start_at: 1.day.ago, end_at: nil) }
      expect(sorted('end_date_asc').last(2)).to contain_exactly(without_phases.id, open_ended.id)
    end

    it 'orders by the name of the first manager' do
      create(:project_moderator, projects: [active], first_name: 'Zoe', last_name: 'Adams')
      create(:project_moderator, projects: [ended], first_name: 'anna', last_name: 'Brown')

      expect(sorted('managers_asc').first(2)).to eq([ended.id, active.id])
      expect(sorted('managers_desc').first(2)).to eq([active.id, ended.id])
    end
  end

  describe 'sort: arranged' do
    let(:admin) { create(:admin) }
    let!(:project1) { create(:project) }
    let!(:project2) { create(:project) }
    let!(:project3) { create(:project) }

    it 'follows the front-office order' do
      # New projects go to the top, so project1 starts last.
      project1.admin_publication.insert_at(0)

      result = described_class.execute(Project.all, { sort: 'arranged' }, current_user: admin)
      expect(result.pluck(:id)).to eq([project1, project3, project2].map(&:id))
    end
  end

  describe '.filter_with_admin_publication' do
    let!(:project_with_admin_pub) { create(:project) }
    let!(:project_without_admin_pub) do
      project = create(:project)
      project.admin_publication.destroy!
      project.reload
      project
    end

    it 'filters out projects without admin_publication' do
      all_projects = Project.all
      filtered_projects = described_class.filter_with_admin_publication(all_projects)

      expect(filtered_projects).to include(project_with_admin_pub)
      expect(filtered_projects).not_to include(project_without_admin_pub)
    end
  end
end
