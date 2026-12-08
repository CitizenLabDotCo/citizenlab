require 'rails_helper'

describe ProjectsFinderService do
  let(:service) { described_class }
  let(:user) { create(:user) }

  describe 'participation_possible' do
    let(:result) { service.new(Project.all, user).participation_possible }

    let!(:active_ideation_project) { create(:project_with_active_ideation_phase) }
    let!(:_past_project) { create(:project_with_two_past_ideation_phases) }
    let!(:_future_project) { create(:project_with_future_native_survey_phase) }

    it 'excludes projects without a published status' do
      create(:project_with_active_ideation_phase, admin_publication_attributes: { publication_status: 'draft' })
      create(:project_with_active_ideation_phase, admin_publication_attributes: { publication_status: 'archived' })

      expect(Project.count).to eq 5
      expect(result.size).to eq 1
      expect(result[0].id).to eq active_ideation_project.id
    end

    it 'excludes projects in draft folder' do
      folder = create(:project_folder, projects: [active_ideation_project])
      folder.admin_publication.update!(publication_status: 'draft')

      expect(Project.count).to eq 3
      expect(result.size).to eq 0
    end

    it 'excludes projects without active participatory (not information) phase' do
      expect(Project.count).to eq 3
      expect(result.size).to eq 1
      expect(result[0].id).to eq active_ideation_project.id
    end

    it 'excludes projects with information phase' do
      create(:project_with_past_ideation_and_current_information_phase)

      expect(Project.count).to eq 4
      expect(result.size).to eq 1
      expect(result[0].id).to eq active_ideation_project.id
    end

    it "lists projects ordered by end_at of projects' active phase (ASC NULLS LAST)" do
      soonest_end_at = active_ideation_project.phases.first.end_at

      active_project2 = create(:project_with_active_ideation_phase)
      active_project2.phases.first.update!(end_at: soonest_end_at + 1.day)
      active_project3 = create(:project_with_active_ideation_phase)
      active_project3.phases.first.update!(end_at: soonest_end_at + 2.days)
      open_ended_project = create(:project_with_active_ideation_phase)
      open_ended_project.phases.first.update!(end_at: nil)

      expect(Project.count).to eq 6
      expect(result.size).to eq 4
      expect(result.map(&:id)).to eq [
        active_ideation_project.id, active_project2.id, active_project3.id, open_ended_project.id
      ]
    end

    # Without the created_at and id tiebreaks, projects would repeat across pages.
    it 'orders projects by id when active phase end dates and creation dates are the same' do
      projects = [active_ideation_project, *create_list(:project_with_active_ideation_phase, 3)]
      end_at = 1.week.from_now
      created_at = 1.day.ago
      projects.each do |project|
        project.phases.first.update!(end_at: end_at)
        project.update!(created_at: created_at)
      end

      expect(result.map(&:id)).to eq Project.where(id: projects).order(:id).pluck(:id)
    end

    it "excludes projects where no action is permitted & no permission is 'fixable'" do
      group = create(:group)
      permission = create(:permission, action: 'posting_idea', permission_scope: active_ideation_project.phases.first, permitted_by: 'users')
      create(:groups_permission, permission_id: permission.id, group: group)
      permission = create(:permission, action: 'commenting_idea', permission_scope: active_ideation_project.phases.first, permitted_by: 'users')
      create(:groups_permission, permission_id: permission.id, group: group)
      permission = create(:permission, action: 'reacting_idea', permission_scope: active_ideation_project.phases.first, permitted_by: 'users')
      create(:groups_permission, permission_id: permission.id, group: group)

      user_requirements_service = Permissions::UserRequirementsService.new(check_groups_and_verification: false)
      action_descriptors = Permissions::PhasePermissionsService.new(
        active_ideation_project.phases.first, user, user_requirements_service: user_requirements_service
      ).action_descriptors

      expect(action_descriptors.all? { |_k, v| v[:enabled] == false }).to be true
      expect(action_descriptors[:posting_idea][:disabled_reason]).to eq 'user_not_in_group'
      expect(action_descriptors[:commenting_idea][:disabled_reason]).to eq 'user_not_in_group'
      expect(action_descriptors[:reacting_idea][:disabled_reason]).to eq 'user_not_in_group'

      expect(Project.count).to eq 3
      expect(result.size).to eq 0
    end

    it "includes projects where no action is permitted, but a permission is 'fixable'" do
      create(:custom_field, required: true)

      user_requirements_service = Permissions::UserRequirementsService.new(check_groups_and_verification: false)
      action_descriptors = Permissions::PhasePermissionsService.new(
        active_ideation_project.phases.first, user, user_requirements_service: user_requirements_service
      ).action_descriptors

      expect(action_descriptors.all? { |_k, v| v[:enabled] == false }).to be true
      expect(action_descriptors[:posting_idea][:disabled_reason]).to eq 'user_missing_requirements'

      expect(Project.count).to eq 3
      expect(result.size).to eq 1
      expect(result[0].id).to eq active_ideation_project.id
    end

    it 'does not invoke unnecessary queries' do
      expect(Project.count).to eq 3

      # The creation of action descriptors for projects that have been selected
      # (as published, with active participatory phase) is the most expensive part of the invoked query chain(s).
      # For this reason, we limit this somewhat to the n projects within the pagination limit.
      expect { result }.not_to exceed_query_limit(50)
    end

    it 'includes projects with active document annotation phase' do
      annotation_project = create(:project)
      create(:phase,
        project: annotation_project,
        participation_method: 'document_annotation',
        start_at: 1.day.ago,
        end_at: 1.day.from_now,
        document_annotation_embed_url: 'https://test.konveio.com/123456')

      expect(Project.count).to eq 4
      expect(result.size).to eq 2
      expect(result.map(&:id)).to include(active_ideation_project.id, annotation_project.id)
    end

    it 'includes projects whose only active phase is a standalone phase' do
      standalone_project = create(:project)
      create(:phase, project: standalone_project, start_at: 2.months.ago, end_at: 1.month.ago)
      create(:phase, :standalone, project: standalone_project, with_permissions: true, start_at: 1.week.ago, end_at: 1.week.from_now)

      expect(result.map(&:id)).to include standalone_project.id
    end

    it 'returns a project with multiple active phases only once' do
      create(:phase, :standalone, project: active_ideation_project, with_permissions: true, start_at: 1.week.ago, end_at: 1.week.from_now)

      expect(result.map(&:id).count(active_ideation_project.id)).to eq 1
    end

    it 'includes a project when its timeline phase denies participation but an active standalone phase allows it' do
      group = create(:group)
      %w[posting_idea commenting_idea reacting_idea].each do |action|
        permission = create(:permission, action:, permission_scope: active_ideation_project.phases.first, permitted_by: 'users')
        create(:groups_permission, permission_id: permission.id, group: group)
      end
      create(:phase, :standalone, project: active_ideation_project, with_permissions: true, start_at: 1.week.ago, end_at: 1.week.from_now)

      expect(result.map(&:id)).to include active_ideation_project.id
    end

    it 'includes a project whose active timeline phase is information when a standalone phase is active' do
      info_project = create(:project_with_past_ideation_and_current_information_phase)
      create(:phase, :standalone, project: info_project, with_permissions: true, start_at: 1.week.ago, end_at: 1.week.from_now)

      expect(result.map(&:id)).to include info_project.id
    end
  end

  describe 'followed_by_user' do
    let(:result) { service.new(Project.all, user).followed_by_user }

    let!(:followed_project) { create(:project) }
    let!(:follower) { create(:follower, followable: followed_project, user: user) }

    let!(:unfollowed_project) { create(:project) }

    it 'includes projects with an archived status' do
      followed_project2 = create(:project, admin_publication_attributes: { publication_status: 'archived' })
      create(:follower, followable: followed_project2, user: user)

      expect(Project.count).to eq 3
      expect(result).to contain_exactly(followed_project, followed_project2)
    end

    it 'excludes projects not followed by user' do
      expect(result).to include(followed_project)
      expect(result).not_to include(unfollowed_project)
    end

    it 'excludes projects in draft folder' do
      active_ideation_project = create(:project_with_active_ideation_phase)
      create(:follower, followable: active_ideation_project, user: user)
      folder = create(:project_folder, projects: [active_ideation_project])
      folder.admin_publication.update!(publication_status: 'draft')

      expect(Project.count).to eq 3
      expect(result).not_to include(active_ideation_project)
    end

    it 'includes projects containing an Idea the user has followed' do
      project_with_followed_idea = create(:project)
      idea = create(:idea, project: project_with_followed_idea)
      create(:follower, followable: idea, user: user)

      expect(service.new(Project.all, user).followed_by_user)
        .to contain_exactly(followed_project, project_with_followed_idea)
    end

    it 'includes projects for an Area the user follows' do
      project_for_followed_area = create(:project)
      area = create(:area)
      create(:areas_project, project: project_for_followed_area, area: area)
      create(:follower, followable: area, user: user)

      expect(service.new(Project.all, user).followed_by_user)
        .to contain_exactly(followed_project, project_for_followed_area)
    end

    it 'includes projects for a GlobalTopic the user follows' do
      project_for_followed_topic = create(:project)
      topic = create(:global_topic)
      create(:projects_global_topic, project: project_for_followed_topic, global_topic: topic)
      create(:follower, followable: topic, user: user)

      expect(service.new(Project.all, user).followed_by_user)
        .to contain_exactly(followed_project, project_for_followed_topic)
    end

    it 'includes projects in a Folder the user follows' do
      project_in_followed_folder = create(:project)
      folder = create(:project_folder, projects: [project_in_followed_folder])
      project_in_followed_folder.admin_publication.update!(parent: folder.admin_publication)
      create(:follower, followable: folder, user: user)

      expect(service.new(Project.all, user).followed_by_user)
        .to contain_exactly(followed_project, project_in_followed_folder)
    end

    it 'orders the projects by the creation date of follows (most recent first)' do
      project2 = create(:project)
      project3 = create(:project)
      project4 = create(:project)

      follower2 = create(:follower, followable: project2, user: user)
      follower3 = create(:follower, followable: project3, user: user)
      follower4 = create(:follower, followable: project4, user: user)

      area = create(:area)
      create(:areas_project, project: project4, area: area)
      follower5 = create(:follower, followable: area, user: user)

      follower.update!(created_at: 4.days.ago)  # user follows followed_project, 4 days ago, so followed_project should be last
      follower2.update!(created_at: 3.days.ago) # user follows project2, 3 days ago, so project2 should be third
      follower3.update!(created_at: 1.day.ago)  # user follows project3, 1 day ago, so project3 should be second
      follower4.update!(created_at: 2.days.ago) # user follows project4, 2 days ago, but ...
      follower5.update!(created_at: 1.hour.ago) # user also follows area of project4, 1 hour ago, so project4 should be first

      expect(result).to eq [project4, project3, project2, followed_project]
    end

    # Regression test to catch bug that is easy to introduce by 'simplifying' the way we select distinct projects.
    it 'does not return duplicates' do
      area = create(:area)
      create(:areas_project, project: followed_project, area: area)
      area2 = create(:area)
      create(:areas_project, project: followed_project, area: area2)
      create(:follower, followable: area, user: user)

      expect(result).to eq [followed_project]
    end
  end

  describe 'finished_or_archived' do
    let!(:finished_project1) { create(:project_with_two_past_ideation_phases) }
    let!(:unfinished_project) { create(:project_with_active_ideation_phase) }

    describe "when passed filter_by: 'finished'" do
      let(:result) { service.new(Project.all, user, { filter_by: 'finished' }).finished_or_archived }

      it 'includes finished projects' do
        expect(Project.count).to eq 2
        expect(result).to eq [finished_project1]
      end

      it 'excludes projects without a published status' do
        _draft_finished_project = create(
          :project_with_two_past_ideation_phases,
          admin_publication_attributes: { publication_status: 'draft' }
        )
        _archived_finished_project = create(
          :project_with_two_past_ideation_phases,
          admin_publication_attributes: { publication_status: 'archived' }
        )

        expect(Project.count).to eq 4
        expect(result).to eq [finished_project1]
      end

      it 'excludes projects in draft folder' do
        folder = create(:project_folder, projects: [finished_project1])
        folder.admin_publication.update!(publication_status: 'draft')

        expect(Project.count).to eq 2
        expect(result).not_to include(finished_project1)
      end

      it 'includes unfinished projects with a last phase that contains a visible report' do
        unfinished_project2 = create(:project)
        create(:phase, project: unfinished_project2, start_at: 2.days.ago, end_at: 2.days.from_now)
        create(:report, phase: unfinished_project2.phases.last, visible: true)

        expect(Project.count).to eq 3
        expect(result).to contain_exactly(finished_project1, unfinished_project2)
      end

      it 'excludes unfinished projects with a last phase that contains an invisible report' do
        unfinished_project2 = create(:project)
        create(:phase, project: unfinished_project2, start_at: 2.days.ago, end_at: 2.days.from_now)
        create(:report, phase: unfinished_project2.phases.last, visible: false)

        expect(Project.count).to eq 3
        expect(result).to contain_exactly(finished_project1)
      end

      it 'excludes unfinished projects with a phase containing a visible report that is not the final phase' do
        unfinished_project2 = create(:project)
        phase1 = create(:phase, project: unfinished_project2, start_at: 3.days.ago, end_at: 2.days.ago)
        _phase2 = create(:phase, project: unfinished_project2, start_at: 1.day.ago, end_at: 1.day.from_now)
        create(:report, phase: phase1, visible: true)

        expect(Project.count).to eq 3
        expect(result).to contain_exactly(finished_project1)
      end

      it 'inludes projects with an endless last phase & visible report in last phase' do
        endless_project = create(:project)
        create(:phase, project: endless_project, start_at: 2.days.ago, end_at: nil)
        create(:report, phase: endless_project.phases.last, visible: true)

        expect(Project.count).to eq 3
        expect(result).to contain_exactly(endless_project, finished_project1)
      end

      it 'excludes projects with an endless last phase & NO report in last phase' do
        endless_project = create(:project)
        create(:phase, project: endless_project, start_at: 3.days.ago, end_at: nil)

        expect(Project.count).to eq 3
        expect(result).to contain_exactly(finished_project1)
      end

      it 'excludes projects with no phase' do
        _phaseless_project = create(:project, phases: [])

        expect(Project.count).to eq 3
        expect(result).to contain_exactly(finished_project1)
      end

      it 'lists projects ordered by last phase end_at DESC' do
        endless_project = create(:project)
        create(:phase, project: endless_project, start_at: 2.days.ago, end_at: nil)
        create(:report, phase: endless_project.phases.last, visible: true)

        finished_project2 = create(:project_with_two_past_ideation_phases)
        finished_project2.phases[1].update!(end_at: 5.days.ago)
        finished_project3 = create(:project_with_two_past_ideation_phases)
        finished_project3.phases[1].update!(end_at: 10.days.ago)

        expect(finished_project3.phases[1].end_at).to be_after(finished_project1.phases[1].end_at)
        expect(finished_project2.phases[1].end_at).to be_after(finished_project3.phases[1].end_at)

        expect(result).to eq [endless_project, finished_project2, finished_project3, finished_project1]
      end

      # Identical creation dates are possible when tenant templates are applied.
      # Without the id tiebreak, projects would repeat across pages.
      it 'orders projects by id when last phase end dates and creation dates are the same' do
        projects = [finished_project1, *create_list(:project_with_two_past_ideation_phases, 3)]
        end_at = 20.days.ago
        created_at = 1.day.ago
        projects.each do |project|
          project.phases.last.update!(end_at: end_at)
          project.update!(created_at: created_at)
        end

        expect(result.map(&:id)).to eq Project.where(id: projects).order(:id).pluck(:id)
      end
    end

    describe "when passed filter_by: 'archived'" do
      let!(:archived_project) do
        create(:project_with_past_information_phase, admin_publication_attributes: { publication_status: 'archived' })
      end

      let!(:_draft_project) do
        create(:project, admin_publication_attributes: { publication_status: 'draft' })
      end

      let!(:_published_project) do
        create(:project, admin_publication_attributes: { publication_status: 'published' })
      end

      let(:result) { service.new(Project.all, user, { filter_by: 'archived' }).finished_or_archived }

      it 'includes archived projects' do
        expect(Project.count).to eq 5
        expect(result).to eq [archived_project]
      end

      it 'includes archived projects with no phase' do
        phaseless_project = create(:project, admin_publication_attributes: { publication_status: 'archived' })

        expect(phaseless_project.phases).to be_empty
        expect(Project.count).to eq 6
        expect(result).to contain_exactly(archived_project, phaseless_project)
      end

      it 'excludes projects in draft folder' do
        folder = create(:project_folder, projects: [archived_project])
        folder.admin_publication.update!(publication_status: 'draft')

        expect(Project.count).to eq 5
        expect(result).not_to include(archived_project)
      end

      it 'lists projects ordered by last_phase end_at DESC (Nulls first)' do
        archived_project2 = create(
          :project_with_past_information_phase,
          admin_publication_attributes: { publication_status: 'archived' }
        )
        archived_project3 = create(
          :project_with_past_information_phase,
          admin_publication_attributes: { publication_status: 'archived' }
        )
        archived_project4 = create(
          :project_with_past_ideation_and_current_information_phase,
          admin_publication_attributes: { publication_status: 'archived' }
        )

        archived_project.phases[0].update!(end_at: nil)
        archived_project2.phases[0].update!(end_at: 2.days.ago)
        archived_project3.phases[0].update!(end_at: 1.day.ago)

        expect(archived_project4.phases[1].end_at).to be_after(archived_project3.phases[0].end_at)
        expect(result).to eq [archived_project, archived_project4, archived_project3, archived_project2]
      end

      it 'lists archived projects with no phase after projects with an endless or past last phase' do
        phaseless_project = create(:project, admin_publication_attributes: { publication_status: 'archived' })
        endless_project = create(
          :project_with_past_information_phase,
          admin_publication_attributes: { publication_status: 'archived' }
        )
        endless_project.phases[0].update!(end_at: nil)

        expect(result).to eq [endless_project, archived_project, phaseless_project]
      end
    end

    describe "when passed filter_by: 'finished_and_archived'" do
      # Should include `finished_project1` and:
      let!(:unfinished_project1) { create(:project) }
      let!(:phase) { create(:phase, project: unfinished_project1, start_at: 2.days.ago, end_at: 2.days.from_now) }
      let!(:_report1) { create(:report, phase: phase, visible: true) }

      let!(:archived_project) do
        create(:project_with_past_information_phase, admin_publication_attributes: { publication_status: 'archived' })
      end

      # Should NOT include:
      let!(:_draft_project) { create(:project, admin_publication_attributes: { publication_status: 'draft' }) }
      let!(:_published_project) { create(:project, admin_publication_attributes: { publication_status: 'published' }) }

      let!(:unfinished_project2) { create(:project) }
      let!(:phase1) { create(:phase, project: unfinished_project2, start_at: 3.days.ago, end_at: 2.days.ago) }
      let!(:_phase2) { create(:phase, project: unfinished_project2, start_at: 1.day.ago, end_at: 1.day.from_now) }
      let!(:_report2) { create(:report, phase: phase1) }

      let(:result) { service.new(Project.all, user, { filter_by: 'finished_and_archived' }).finished_or_archived }

      it 'includes expected projects' do
        expect(Project.count).to eq 7
        expect(result).to contain_exactly(finished_project1, archived_project, unfinished_project1)
      end

      it 'includes archived projects with no phase, but excludes published projects with no phase' do
        archived_phaseless_project = create(:project, admin_publication_attributes: { publication_status: 'archived' })
        _published_phaseless_project = create(:project)

        expect(result).to contain_exactly(finished_project1, archived_project, unfinished_project1, archived_phaseless_project)
      end

      it 'lists projects ordered by last phase end_at DESC (Nulls first)' do
        endless_project = create(:project)
        create(:phase, project: endless_project, start_at: 2.days.ago, end_at: nil)
        create(:report, phase: endless_project.phases.last, visible: true)

        finished_project1.phases[1].update!(end_at: 3.days.ago)
        archived_project.phases[0].update!(end_at: 5.days.ago)

        expect(unfinished_project1.phases[0].end_at).to be_after(finished_project1.phases[1].end_at)

        expect(result).to eq [endless_project, unfinished_project1, finished_project1, archived_project]
      end

      it 'lists archived projects with no phase last' do
        phaseless_project = create(:project, admin_publication_attributes: { publication_status: 'archived' })

        expect(result.last).to eq phaseless_project
        expect(result.size).to eq 4
      end

      it 'excludes projects in draft folder' do
        folder = create(:project_folder, projects: [unfinished_project1, archived_project])
        folder.admin_publication.update!(publication_status: 'draft')

        expect(Project.count).to eq 7
        expect(result).not_to include(unfinished_project1)
        expect(result).not_to include(archived_project)
      end
    end

    describe 'SQL syntax fixes' do
      it 'can count results without SQL syntax error' do
        # This test specifically verifies the fix for the COUNT(DISTINCT ON (...)) SQL error
        # We use .count because it forces Rails to wrap the query in a COUNT(*) statement,
        # which exposes SQL syntax issues that wouldn't appear when just iterating through results.
        # This is important because Rails uses COUNT internally for pagination.
        result = service.new(Project.all, user, { filter_by: 'finished_and_archived' }).finished_or_archived

        # This should not raise a SQL syntax error
        expect { result.count }.not_to raise_error
        expect(result.count).to be >= 0
      end

      it 'can access individual projects without SQL syntax error' do
        # This test verifies that accessing individual projects works after the subquery fix
        result = service.new(Project.all, user, { filter_by: 'finished_and_archived' }).finished_or_archived

        # This should not raise a column "last_phase_end_at" does not exist error
        expect { result.first }.not_to raise_error
        expect { result.to_a }.not_to raise_error
      end
    end
  end

  describe 'projects_for_areas' do
    let!(:area1) { create(:area) }
    let!(:area2) { create(:area) }
    let!(:project_with_areas) { create(:project_with_active_ideation_phase) }
    let!(:_areas_project1) { create(:areas_project, project: project_with_areas, area: area1) }
    let!(:_areas_project2) { create(:areas_project, project: project_with_areas, area: area2) }

    let!(:project_for_all_areas) { create(:project_with_active_ideation_phase, include_all_areas: true) }

    let!(:_project_without_area) { create(:project) }

    it 'Lists projects for a given area OR for all areas' do
      result = service.new(Project.all, user, { areas: [area1.id] }).projects_for_areas

      expect(Project.count).to eq 3
      expect(result).to contain_exactly(project_with_areas, project_for_all_areas)
    end

    it 'Orders projects by created_at DESC' do
      project2 = create(:project)
      project3 = create(:project)
      create(:areas_project, project: project2, area: area1)
      create(:areas_project, project: project3, area: area1)

      project_with_areas.update!(created_at: 4.days.ago)
      project2.update!(created_at: 1.day.ago)
      project3.update!(created_at: 3.days.ago)
      project_for_all_areas.update!(created_at: 2.days.ago)

      result = service.new(Project.all, user, { areas: [area1.id] }).projects_for_areas

      expect(result).to eq [project2, project_for_all_areas, project3, project_with_areas]
    end

    it 'Does not return duplicate projects when more than one areas_project matches' do
      result = service.new(Project.all, user, { areas: [area1.id, area2.id] }).projects_for_areas

      expect(result).to eq [project_for_all_areas, project_with_areas]
    end

    it 'Returns projects for followed areas & for all areas when areas param is nil' do
      create(:follower, followable: area1, user: user)

      result = service.new(Project.all, user, {}).projects_for_areas

      expect(result).to contain_exactly(project_with_areas, project_for_all_areas)
    end

    it 'Does not include draft projects, even for an admin' do
      user = create(:admin)
      project_with_areas.update!(admin_publication_attributes: { publication_status: 'draft' })

      result = service.new(Project.all, user, { areas: [area1.id] }).projects_for_areas

      expect(result).to eq [project_for_all_areas]
    end

    it 'excludes projects in draft folder' do
      folder = create(:project_folder, projects: [project_with_areas, project_for_all_areas])
      folder.admin_publication.update!(publication_status: 'draft')

      create(:follower, followable: area1, user: user)

      result = service.new(Project.all, user, { areas: [area1.id] }).projects_for_areas

      expect(Project.count).to eq 3
      expect(result).not_to include(project_with_areas)
      expect(result).not_to include(project_for_all_areas)
    end
  end
end
