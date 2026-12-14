# frozen_string_literal: true

require 'rails_helper'

describe IdeaPolicy do
  subject(:policy) { described_class.new(user, idea) }

  let(:scope) { IdeaPolicy::Scope.new(user, project.ideas) }
  let(:editing_idea_disabled_reason) { Permissions::IdeaPermissionsService.new(idea, user).denied_reason_for_action('editing_idea') }

  # runs for a method that supports public visibility and for one that
  # does not. The host context defines `author`, `idea` and `project`.
  shared_examples 'show on a draft input' do
    context 'for the author' do
      let(:user) { author }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:draft_by_phase)
      end
    end

    context 'for the author who did not complete registration' do
      let(:user) do
        author.update!(registration_completed_at: nil)
        author
      end

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:draft_by_phase)
      end
    end

    context 'for a resident who is not the author' do
      let(:user) { create(:user) }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
      end
    end

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:draft_by_phase)
      end
    end

    context 'for a project moderator who can moderate' do
      let(:user) { create(:project_moderator, projects: [project]) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
      end
    end

    context 'for a project moderator who cannot moderate' do
      let(:user) { create(:project_moderator) }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
      end
    end
  end

  context 'on an idea in a public project' do
    let!(:space) { create(:space) }
    let(:project) { create(:single_phase_ideation_project, space: space) }
    let!(:folder) { create(:project_folder, projects: [project], space: space) }
    let!(:idea) { create(:idea, project: project, phases: project.phases) }

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a resident who is not the idea author' do
      let(:user) { create(:user) }

      it do
        is_expected.to     permit(:show)
        is_expected.to     permit(:by_slug)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a resident who did not complete registration who is the idea author' do
      let :user do
        idea.author.update!(registration_completed_at: nil)
        idea.author
      end

      it do
        is_expected.to     permit(:show)
        is_expected.to     permit(:by_slug)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a user who is the idea author' do
      let(:user) { idea.author }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        is_expected.not_to permit(:update_answers)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on public idea in their scope' do
      it do
        is_expected.to permit(:show)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on public idea outside their scope' do
      it do
        is_expected.to permit(:show)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a project moderator who can moderate' do
      let(:user) { create(:project_moderator, projects: [project]) }

      it_behaves_like 'moderator on public idea in their scope'
    end

    context 'for a project moderator who cannot moderate' do
      let(:user) { create(:project_moderator) }

      it_behaves_like 'moderator on public idea outside their scope'
    end

    context 'for a folder moderator who can moderate' do
      let(:user) { create(:project_folder_moderator, project_folders: [folder]) }

      it_behaves_like 'moderator on public idea in their scope'
    end

    context 'for a folder moderator who cannot moderate' do
      let(:user) { create(:project_folder_moderator) }

      it_behaves_like 'moderator on public idea outside their scope'
    end

    context 'for a space moderator who can moderate' do
      let(:user) { create(:space_moderator, spaces: [space]) }

      it_behaves_like 'moderator on public idea in their scope'
    end

    context 'for a space moderator who cannot moderate' do
      let(:user) { create(:space_moderator) }

      it_behaves_like 'moderator on public idea outside their scope'
    end

    context 'when there is a posting idea disabled reason' do
      %w[posting_disabled posting_limited_max_reached].each do |disabled_reason|
        context "when the disabled reason is excluded for update: '#{disabled_reason}'" do
          before do
            case disabled_reason
            when 'posting_disabled'
              project.phases.first.update!(submission_enabled: false)
            when 'posting_limited_max_reached'
              create(:idea, project: idea.project, author: idea.author)
              allow_any_instance_of(ParticipationMethod::Ideation)
                .to receive(:allow_posting_again_after).and_return(nil)
            end
          end

          context 'for an admin' do
            let(:user) { create(:admin) }

            it do
              is_expected.to permit(:show)
              is_expected.to permit(:by_slug)
              is_expected.to permit(:create)
              is_expected.to permit(:update)
              expect(editing_idea_disabled_reason).to be_nil
              is_expected.to permit(:destroy)
              is_expected.to permit(:index_xlsx)

              expect(scope.resolve.size).to eq project.ideas.count
            end
          end

          context 'for the author' do
            let(:user) { idea.author }

            it do
              is_expected.to permit(:show)
              is_expected.to permit(:by_slug)
              expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
              is_expected.to permit(:update)
              expect(editing_idea_disabled_reason).to be_nil
              is_expected.to permit(:destroy)
              is_expected.not_to permit(:index_xlsx)

              expect(scope.resolve.size).to eq project.ideas.count
            end

            context 'when the idea is going to be published' do
              before do
                idea.update!(publication_status: 'draft')
                idea.publication_status = 'published'
              end

              it "doesn't allow to create/update idea" do
                expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
                expect { policy.update? }.to raise_error(Pundit::NotAuthorizedError)
              end
            end
          end
        end
      end
    end

    context "when the disabled reason is not excluded for update: 'posting_not_supported'" do
      before do
        allow_any_instance_of(Permissions::PhasePermissionsService)
          .to receive(:denied_reason_for_action).and_return('posting_not_supported')
      end

      context 'for an admin' do
        let(:user) { create(:admin) }

        it do
          is_expected.to permit(:show)
          is_expected.to permit(:by_slug)
          is_expected.to permit(:create)
          is_expected.to permit(:update)
          expect(editing_idea_disabled_reason).to be_nil
          is_expected.to permit(:destroy)
          is_expected.to permit(:index_xlsx)

          expect(scope.resolve.size).to eq 1
        end
      end

      context 'for the author' do
        let(:user) { idea.author }

        it do
          is_expected.to permit(:show)
          is_expected.to permit(:by_slug)
          is_expected.not_to permit(:index_xlsx)
          expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
          expect { policy.update? }.to raise_error(Pundit::NotAuthorizedError)
          expect { policy.destroy? }.to raise_error(Pundit::NotAuthorizedError)

          expect(scope.resolve.size).to eq 1
        end
      end
    end

    context 'when the idea is in draft status' do
      let(:author) { create(:user) }
      let!(:idea) { create(:idea, project: project, phases: project.phases, publication_status: 'draft', author: author) }

      describe 'show' do
        it_behaves_like 'show on a draft input'

        context 'for a cosponsor of the idea' do
          let(:user) { create(:user) }

          before { idea.cosponsors << user }

          it do
            is_expected.to permit(:show)
            is_expected.to permit(:by_slug)
          end
        end
      end
    end
  end

  context 'on a published native survey response in a public project' do
    let!(:proposed_status) { create(:idea_status_proposed) }
    let!(:space) { create(:space) }
    let(:project) { create(:single_phase_native_survey_project, space: space) }
    let!(:folder) { create(:project_folder, projects: [project], space: space) }
    let(:idea) { create(:native_survey_response, project: project) }

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
        is_expected.not_to permit(:update)
        is_expected.not_to permit(:update_answers)
        is_expected.not_to permit(:answer_edits)
        is_expected.not_to permit(:create_manual_response)
        is_expected.not_to permit(:dismiss_spam)
        is_expected.not_to permit(:update_tags)
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a resident who is not the response author' do
      let(:user) { create(:user) }

      it do
        is_expected.not_to     permit(:show)
        is_expected.not_to     permit(:by_slug)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        is_expected.not_to permit(:update_answers)
        is_expected.not_to permit(:answer_edits)
        is_expected.not_to permit(:create_manual_response)
        is_expected.not_to permit(:dismiss_spam)
        is_expected.not_to permit(:update_tags)
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a resident who is the response author' do
      let(:user) { idea.author }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:update)
        is_expected.not_to permit(:update_answers)
        is_expected.not_to permit(:answer_edits)
        is_expected.not_to permit(:create_manual_response)
        is_expected.not_to permit(:dismiss_spam)
        is_expected.not_to permit(:update_tags)
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end

      context 'with an unsaved idea' do
        let(:project) { create(:project_with_active_native_survey_phase) }
        let(:user) { create(:user) }
        let(:idea) { build(:native_survey_response, project:, author: user) }

        it do
          is_expected.to permit(:create)
        end
      end
    end

    context 'for the response author who did not complete registration' do
      let(:user) do
        idea.author.update!(registration_completed_at: nil)
        idea.author
      end

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.not_to permit(:update)
        is_expected.to permit(:update_answers)
        is_expected.to permit(:answer_edits)
        is_expected.to permit(:create_manual_response)
        is_expected.to permit(:dismiss_spam)
        is_expected.to permit(:update_tags)
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on native survey response in their scope' do
      it do
        is_expected.to permit(:show)
        is_expected.to permit(:create)
        is_expected.not_to permit(:update)
        is_expected.to permit(:update_answers)
        is_expected.to permit(:answer_edits)
        is_expected.to permit(:create_manual_response)
        is_expected.to permit(:dismiss_spam)
        is_expected.to permit(:update_tags)
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on native survey response outside their scope' do
      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        is_expected.not_to permit(:update_answers)
        is_expected.not_to permit(:answer_edits)
        is_expected.not_to permit(:create_manual_response)
        is_expected.not_to permit(:dismiss_spam)
        is_expected.not_to permit(:update_tags)
        is_expected.not_to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a project moderator who can moderate' do
      let(:user) { create(:project_moderator, projects: [project]) }

      it_behaves_like 'moderator on native survey response in their scope'
    end

    context 'for a project moderator who cannot moderate' do
      let(:user) { create(:project_moderator) }

      it_behaves_like 'moderator on native survey response outside their scope'
    end

    context 'for a folder moderator who can moderate' do
      let(:user) { create(:project_folder_moderator, project_folders: [folder]) }

      it_behaves_like 'moderator on native survey response in their scope'
    end

    context 'for a folder moderator who cannot moderate' do
      let(:user) { create(:project_folder_moderator) }

      it_behaves_like 'moderator on native survey response outside their scope'
    end

    context 'for a space moderator who can moderate' do
      let(:user) { create(:space_moderator, spaces: [space]) }

      it_behaves_like 'moderator on native survey response in their scope'
    end

    context 'for a space moderator who cannot moderate' do
      let(:user) { create(:space_moderator) }

      it_behaves_like 'moderator on native survey response outside their scope'
    end

    context 'when the response was typed in from paper' do
      let(:idea) { create(:native_survey_response, project: project, channel: 'paper') }
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:update_answers)
        is_expected.to permit(:answer_edits)
      end
    end
  end

  context 'on a community monitor survey response' do
    let(:user) { create(:admin) }
    let(:idea) do
      create(:idea_status_proposed)
      project = create(:community_monitor_project)
      create(:native_survey_response, project: project, creation_phase: project.phases.first)
    end

    it { is_expected.not_to permit(:update_answers) }
    it { is_expected.not_to permit(:create_manual_response) }
  end

  context 'on a draft native survey response' do
    let(:phase) { create(:active_native_survey_phase, with_permissions: true) }
    let(:project) { phase.project }
    let(:permission) { phase.permissions.find_by(action: 'posting_idea') }
    let(:idea) do
      create(
        :native_survey_response,
        publication_status: 'draft',
        project: project,
        creation_phase: phase,
        author: user
      )
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it { is_expected.not_to permit(:update_answers) }
    end

    context 'for a visitor when posting requires sign-in' do
      let(:user) { nil }

      before { permission.update!(permitted_by: 'users') }

      it 'raises, since an author-less draft could never be published' do
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError, /user_not_signed_in/)
      end
    end

    context 'for a visitor when posting is open to everyone' do
      let(:user) { nil }

      before { permission.update!(permitted_by: 'everyone') }

      it { is_expected.to permit(:create) }
    end

    context 'for a user who has not met the requirements yet' do
      let(:user) { create(:user) }

      before do
        permission.update!(permitted_by: 'users', custom_fields_behavior: 'global')
        create(:custom_field_gender, required: true)
      end

      it { is_expected.to permit(:create) }
    end

    context 'for a resident when posting is limited to admins and moderators' do
      let(:user) { create(:user) }

      before { permission.update!(permitted_by: 'admins_moderators') }

      it 'raises' do
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError, /user_not_permitted/)
      end
    end

    context 'for a resident outside the permitted group' do
      let(:user) { create(:user) }

      before { permission.update!(permitted_by: 'users', groups: [create(:group)]) }

      it 'raises' do
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError, /user_not_in_group/)
      end
    end

    describe 'show' do
      let(:author) { create(:user) }
      let(:idea) do
        create(
          :native_survey_response,
          publication_status: 'draft',
          project: project,
          creation_phase: phase,
          author: author
        )
      end

      it_behaves_like 'show on a draft input'
    end

    context 'when submission is disabled on the phase' do
      let(:user) { create(:user) }

      before { phase.update!(submission_enabled: false) }

      it 'raises' do
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError, /posting_disabled/)
      end
    end

    context 'for a resident when the project is not visible to them' do
      let(:user) { create(:user) }

      before { project.update!(visible_to: 'admins') }

      it { is_expected.not_to permit(:create) }
    end

    context 'when the phase is over' do
      let(:phase) { create(:native_survey_phase, start_at: 2.months.ago, end_at: 1.month.ago) }
      let(:user) { create(:user) }

      it 'raises with the context denied reason' do
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
      end
    end
  end

  context 'on idea in a private admins project' do
    let!(:space) { create(:space) }
    let(:project) { create(:private_admins_project, space: space) }
    let!(:folder) { create(:project_folder, projects: [project], space: space) }
    let!(:idea) { create(:idea, project: project) }

    context "for the idea's author who can no longer see the project" do
      let(:user) { idea.author }

      it { is_expected.not_to permit(:update) }
    end

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on private admins idea in their scope' do
      it do
        is_expected.to permit(:show)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on private admins idea outside their scope' do
      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a project moderator who can moderate' do
      let(:user) { create(:project_moderator, projects: [project]) }

      it_behaves_like 'moderator on private admins idea in their scope'
    end

    context 'for a project moderator who cannot moderate' do
      let(:user) { create(:project_moderator) }

      it_behaves_like 'moderator on private admins idea outside their scope'
    end

    context 'for a folder moderator who can moderate' do
      let(:user) { create(:project_folder_moderator, project_folders: [folder]) }

      it_behaves_like 'moderator on private admins idea in their scope'
    end

    context 'for a folder moderator who cannot moderate' do
      let(:user) { create(:project_folder_moderator) }

      it_behaves_like 'moderator on private admins idea outside their scope'
    end

    context 'for a space moderator who can moderate' do
      let(:user) { create(:space_moderator, spaces: [space]) }

      it_behaves_like 'moderator on private admins idea in their scope'
    end

    context 'for a space moderator who cannot moderate' do
      let(:user) { create(:space_moderator) }

      it_behaves_like 'moderator on private admins idea outside their scope'
    end

    context 'when the idea is in draft status' do
      let!(:idea) { create(:idea, project: project, publication_status: 'draft') }

      describe 'show' do
        # A draft is only ever readable by its author, so the project visibility
        # check that applies to published inputs adds nothing here.
        context "for the author, who can no longer see the idea's project" do
          let(:user) { idea.author }

          it do
            is_expected.to permit(:show)
            is_expected.to permit(:by_slug)
            is_expected.to permit(:draft_by_phase)
          end
        end
      end
    end
  end

  context 'for a visitor on an idea in a private groups project' do
    let!(:user) { nil }
    let!(:project) { create(:private_groups_project) }
    let!(:idea) { create(:idea, project: project) }

    it do
      is_expected.not_to permit(:show)
      is_expected.not_to permit(:by_slug)
      expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
      is_expected.not_to permit(:update)
      expect(editing_idea_disabled_reason).to be_present
      is_expected.not_to permit(:destroy)
      is_expected.not_to permit(:index_xlsx)

      expect(scope.resolve.size).to eq 0
    end
  end

  context "for a user on an idea in a private groups project where she's not member of a manual group with access" do
    let!(:user) { create(:user) }
    let!(:project) { create(:private_groups_project) }
    let!(:idea) { create(:idea, project: project) }

    it do
      is_expected.not_to permit(:show)
      is_expected.not_to permit(:by_slug)
      is_expected.not_to permit(:create)
      is_expected.not_to permit(:update)
      expect(editing_idea_disabled_reason).to be_present
      is_expected.not_to permit(:destroy)
      is_expected.not_to permit(:index_xlsx)

      expect(scope.resolve.size).to eq 0
    end
  end

  context "for a user on an idea in a private groups project where she's a member of a manual group with access" do
    let!(:user) { create(:user) }
    let!(:project) { create(:private_groups_project, user: user) }
    let!(:idea) { create(:idea, project: project) }

    it do
      is_expected.to permit(:show)
      is_expected.to permit(:by_slug)
      is_expected.not_to permit(:create)
      is_expected.not_to permit(:update)
      expect(editing_idea_disabled_reason).to be_present
      is_expected.not_to permit(:destroy)
      is_expected.not_to permit(:index_xlsx)

      expect(scope.resolve.size).to eq 1
    end
  end

  context 'for an admin on an idea in a private groups project' do
    let!(:user) { create(:admin) }
    let!(:project) { create(:private_groups_project) }
    let!(:idea) { create(:idea, project: project) }

    it do
      is_expected.to permit(:show)
      is_expected.to permit(:by_slug)
      is_expected.to permit(:create)
      is_expected.to permit(:update)
      expect(editing_idea_disabled_reason).to be_nil
      is_expected.to permit(:destroy)
      is_expected.to permit(:index_xlsx)

      expect(scope.resolve.size).to eq 1
    end
  end

  context 'on idea in a draft project' do
    let(:project) { create(:project_with_active_ideation_phase, admin_publication_attributes: { publication_status: 'draft' }) }
    let(:author) { create(:user) }
    let!(:idea) { create(:idea, project: project, author: author) }

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      it do
        is_expected.not_to permit(:show)
        is_expected.not_to permit(:by_slug)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end
  end

  context 'on idea for a budgeting project' do
    let(:project) { create(:single_phase_budgeting_project) }
    let(:author) { create(:user) }
    let!(:idea) { create(:idea, project: project, author: author) }

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present

        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for the author' do
      let(:user) { author }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:index_xlsx)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        expect { policy.update? }.to raise_error(Pundit::NotAuthorizedError)
        expect { policy.destroy? }.to raise_error(Pundit::NotAuthorizedError)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end
  end

  context 'on idea for a project of which the last phase has ended' do
    let(:project) do
      create(:project_with_current_phase, phases_config: { sequence: 'xxc' }).tap do |project|
        project.phases.max_by(&:start_at).destroy!
      end.reload
    end
    let(:author) { create(:user) }
    let!(:idea) { create(:idea, project: project, author: author, phases: project.phases) }

    context 'for a visitor' do
      let(:user) { nil }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to be_present

        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for the author' do
      let(:user) { author }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:index_xlsx)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        expect { policy.update? }.to raise_error(Pundit::NotAuthorizedError)
        expect { policy.destroy? }.to raise_error(Pundit::NotAuthorizedError)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end
  end

  context 'for blocked author' do
    let(:user) { create(:user, block_end_at: 5.days.from_now) }
    let(:idea) { create(:idea, author: user, project: create(:single_phase_ideation_project)) }

    it_behaves_like 'policy for blocked user'
  end

  # It appears we actually create an idea when a user submits a native survey
  context 'for blocked user submitting a survey' do
    let(:user) { create(:user, block_end_at: 5.days.from_now) }
    let(:idea) { create(:idea, author: user, project: create(:single_phase_typeform_survey_project)) }

    it_behaves_like 'policy for blocked user'
  end

  context 'with phase permissions' do
    let(:author) { create(:user) }
    let(:permitted_by) { 'admins_moderators' }
    let(:participation_method) { 'ideation' }
    let(:submission_enabled) { true }
    let(:project) do
      create(:single_phase_ideation_project, phase_attrs: {
        with_permissions: true,
        submission_enabled: submission_enabled,
        participation_method: participation_method,
        native_survey_title_multiloc: { 'en' => 'Survey' },
        native_survey_button_multiloc: { 'en' => 'Take the survey' }
      }).tap do |project|
        project.phases.first.permissions.find_by(action: 'posting_idea').update!(permitted_by: permitted_by)
      end
    end
    let!(:idea) do
      create(:idea_status_proposed)
      phase = project.phases.first
      create(:idea, project: project, author: author, creation_phase: phase.pmethod.supports_survey_form? ? phase : nil)
    end

    context "for a visitor with posting permissions granted to 'everyone'" do
      let(:user) { nil }
      let(:permitted_by) { 'everyone' }

      describe 'in a participation method where everyone can post' do
        let(:participation_method) { 'native_survey' }

        it do
          is_expected.not_to permit(:show)
          is_expected.to permit(:create)
          is_expected.not_to permit(:update)
          expect(editing_idea_disabled_reason).to be_present
          is_expected.not_to permit(:destroy)
          is_expected.not_to permit(:index_xlsx)
        end
      end

      describe 'in a participation method where sign-in is required to post' do
        let(:participation_method) { 'ideation' }

        it do
          is_expected.to permit(:show)
          is_expected.to permit(:create)
          is_expected.not_to permit(:update)
          expect(editing_idea_disabled_reason).to be_present
          is_expected.not_to permit(:destroy)
          is_expected.not_to permit(:index_xlsx)

          expect(scope.resolve.size).to eq 1
        end
      end
    end

    context 'for the author of an idea in a project where posting is not permitted' do
      let(:user) { author }
      let(:submission_enabled) { false }

      it do
        is_expected.to permit(:show)
        expect { policy.create? }.to raise_error(Pundit::NotAuthorizedError)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end
  end

  context 'on a proposal that is in pre-screening' do
    let(:project) { create(:single_phase_proposals_project, phase_attrs: { prescreening_mode: 'all' }) }
    let(:idea) { create(:proposal, project: project, publication_status: 'submitted', idea_status: create(:proposals_status, code: 'prescreening')) }
    let!(:cosponsorship) { create(:cosponsorship, idea:, status: 'pending') }

    before do
      settings = AppConfiguration.instance.settings
      settings['input_cosponsorship'] = { 'allowed' => true, 'enabled' => true }
      AppConfiguration.instance.update!(settings: settings)
    end

    context "for a normal user that's not the author" do
      let(:user) { create(:user) }

      it do
        is_expected.not_to permit(:show)
        expect(scope.resolve.size).to eq 0
      end
    end

    context 'for a normal user invited as a cosponsor' do
      let(:user) { cosponsorship.user }

      it do
        is_expected.to permit(:show)
        expect(scope.resolve.size).to eq 1
      end
    end
  end

  context 'on a common ground input in a public project' do
    let!(:space) { create(:space) }
    let(:project) { create(:project, space: space) }
    let(:phase) { create(:common_ground_phase, :ongoing, with_permissions: true, project: project) }
    let!(:folder) { create(:project_folder, projects: [project], space: space) }
    let!(:idea) { create(:common_ground_input, :with_author, phase: phase) }

    context 'for a visitor' do
      let(:user) { nil }

      context 'when posting is permitted to everyone' do
        before do
          phase.permissions.find_by(action: 'posting_idea').update! permitted_by: 'everyone'
        end

        # Even when posting is permitted, common ground inputs cannot be created by
        # visitors because the participation method do not allow inputs without an author.
        it { is_expected.not_to permit(:create) }
      end

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to eq('not_author')
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a resident who is not the input author' do
      let(:user) { create(:user) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to eq('not_author')
        is_expected.not_to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a user who is the input author' do
      let(:user) { idea.author }

      context 'when the input has no reactions' do
        it { is_expected.to permit(:update) }
        it { expect(editing_idea_disabled_reason).to be_nil }
      end

      context 'when the input has reactions' do
        before { create(:reaction, reactable: idea, mode: 'up') }

        it { expect { policy.update? }.to raise_error(Pundit::NotAuthorizedError) }
        it { expect(editing_idea_disabled_reason).to eq('votes_exist') }
      end

      context 'when the inputs has only self-reactions' do
        before { create(:reaction, reactable: idea, mode: 'up', user: idea.author) }

        it { is_expected.to permit(:update) }
        it { expect(editing_idea_disabled_reason).to be_nil }
      end

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:destroy)
        is_expected.not_to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for an admin' do
      let(:user) { create(:admin) }

      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on common ground input in their scope' do
      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.to permit(:create)
        is_expected.to permit(:update)
        expect(editing_idea_disabled_reason).to be_nil
        is_expected.to permit(:destroy)
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    shared_examples 'moderator on common ground input outside their scope' do
      it do
        is_expected.to permit(:show)
        is_expected.to permit(:by_slug)
        is_expected.not_to permit(:create)
        is_expected.not_to permit(:update)
        expect(editing_idea_disabled_reason).to eq('not_author')
        is_expected.not_to permit(:destroy)

        # The `index_xlsx` action is allowed, but the ideas will be filtered by the
        # policy scope.
        is_expected.to permit(:index_xlsx)

        expect(scope.resolve.size).to eq 1
      end
    end

    context 'for a project moderator who can moderate' do
      let(:user) { create(:project_moderator, projects: [project]) }

      it_behaves_like 'moderator on common ground input in their scope'
    end

    context 'for a project moderator who cannot moderate' do
      let(:user) { create(:project_moderator) }

      it_behaves_like 'moderator on common ground input outside their scope'
    end

    context 'for a folder moderator who can moderate' do
      let(:user) { create(:project_folder_moderator, project_folders: [folder]) }

      it_behaves_like 'moderator on common ground input in their scope'
    end

    context 'for a folder moderator who cannot moderate' do
      let(:user) { create(:project_folder_moderator) }

      it_behaves_like 'moderator on common ground input outside their scope'
    end

    context 'for a space moderator who can moderate' do
      let(:user) { create(:space_moderator, spaces: [space]) }

      it_behaves_like 'moderator on common ground input in their scope'
    end

    context 'for a space moderator who cannot moderate' do
      let(:user) { create(:space_moderator) }

      it_behaves_like 'moderator on common ground input outside their scope'
    end
  end

  describe 'move_to_bin?' do
    subject { described_class.new(user, idea) }

    let(:idea) { create(:idea) }

    before { SettingsService.new.activate_feature!('project_backoffice_redesign') }

    context 'for a moderator of the project' do
      let(:user) { create(:project_moderator, projects: [idea.project]) }

      it { is_expected.to permit(:move_to_bin) }
    end

    context 'for its author' do
      let(:user) { idea.author }

      it { is_expected.not_to permit(:move_to_bin) }
    end

    context 'for an admin without the redesigned Manage view, which shows the bin' do
      let(:user) { create(:admin) }

      before { SettingsService.new.deactivate_feature!('project_backoffice_redesign') }

      it { is_expected.not_to permit(:move_to_bin) }
    end

    context 'for an admin on a voting option' do
      let(:user) { create(:admin) }
      let(:idea) do
        project = create(:single_phase_budgeting_project)
        create(:idea, project: project, phases: project.phases)
      end

      it { is_expected.not_to permit(:move_to_bin) }
    end
  end
end
