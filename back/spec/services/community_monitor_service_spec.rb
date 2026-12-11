# frozen_string_literal: true

require 'rails_helper'

describe CommunityMonitorService do
  let(:service) { described_class.new }
  let!(:project) { create(:community_monitor_project) }
  let(:current_user) { create(:admin) }

  describe '#enabled?' do
    context 'when feature is enabled' do
      it 'returns true' do
        expect(service.enabled?).to be true
      end
    end

    context 'when feature is disabled' do
      before { SettingsService.new.deactivate_feature! 'community_monitor' }

      it 'returns false' do
        expect(service.enabled?).to be false
      end
    end
  end

  describe '#project_id' do
    context 'when feature flag is enabled' do
      context 'when project ID is set' do
        it 'returns the project ID' do
          expect(service.project_id).to eq project.id
        end
      end

      context 'when project ID is not set' do
        before { AppConfiguration.instance.settings['community_monitor']['project_id'] = nil }

        it 'returns nil' do
          expect(service.project_id).to be_nil
        end
      end
    end

    context 'when feature flag is disabled' do
      before { SettingsService.new.deactivate_feature! 'community_monitor' }

      it 'returns nil' do
        expect(service.project_id).to be_nil
      end
    end
  end

  describe '#find_or_create_project' do
    context 'when project exists' do
      context 'when feature is enabled' do
        context 'when project ID is set' do
          it 'returns the existing project' do
            found_project = service.find_or_create_project(current_user)
            expect(found_project.id).to eq project.id
          end
        end

        context 'when project ID is not set in settings' do
          before { AppConfiguration.instance.settings['community_monitor']['project_id'] = nil }

          it 'updates the project ID in settings and returns it' do
            found_project = service.find_or_create_project(current_user)
            expect(found_project.id).to eq project.id
            expect(AppConfiguration.instance.settings['community_monitor']['project_id']).to eq project.id
          end
        end
      end

      # The survey is open to everyone, which only holds while the phase has a
      # permission of its own: without one it would inherit the global
      # 'visiting' permission and start asking people to sign in.
      context 'when the existing project was populated without a permission' do
        let(:phase) { project.phases.first }

        before do
          Permission.where(permission_scope: phase).destroy_all
          AppConfiguration.instance.settings['community_monitor']['project_id'] = nil
        end

        it 'gives the phase a permission of its own, open to everyone' do
          service.find_or_create_project(current_user)

          permission = Permission.find_by(permission_scope: phase, action: 'posting_idea')
          expect(permission.permitted_by).to eq 'everyone'
          expect(permission).not_to be_inherited
        end

        it 'leaves an existing permission alone, since it may have been narrowed on purpose' do
          Permission.create!(action: 'posting_idea', permission_scope: phase, permitted_by: 'admins_moderators')

          expect { service.find_or_create_project(current_user) }.not_to change(Permission, :count)
          expect(Permission.find_by(permission_scope: phase).permitted_by).to eq 'admins_moderators'
        end
      end

      context 'when feature is disabled' do
        before { SettingsService.new.deactivate_feature! 'community_monitor' }

        it 'raises not found' do
          expect { service.find_or_create_project(current_user) }.to raise_error(ActiveRecord::RecordNotFound)
        end
      end
    end

    context 'when project does not exist' do
      let!(:old_project_id) { project.id }

      before do
        project.destroy!
        AppConfiguration.instance.settings['community_monitor']['project_id'] = nil
      end

      context 'user is an admin' do
        it 'creates the community monitor project, phase, permissions and form' do
          created_project = service.find_or_create_project(current_user)
          created_phase = Phase.first
          created_permission = Permission.first
          created_form = CustomForm.first
          expect(created_project.hidden).to be true
          expect(created_project.internal_role).to eq 'community_monitor'
          expect(created_project.title_multiloc['en']).to eq 'Community monitor'
          expect(created_phase.project).to eq created_project
          expect(created_phase.participation_method).to eq 'community_monitor_survey'
          expect(created_phase.title_multiloc['en']).to eq 'Community monitor'
          expect(created_permission.permission_scope).to eq created_phase
          expect(created_permission.permitted_by).to eq 'everyone'
          # A permission of its own, rather than one inherited from 'visiting'.
          expect(created_permission).not_to be_inherited
          expect(created_form.participation_context).to eq created_phase
          expect(created_form.custom_fields.count).to eq 15

          settings = AppConfiguration.instance.settings
          expect(settings['community_monitor']['project_id']).to eq created_project.id
          expect(settings['community_monitor']['project_id']).not_to eq old_project_id
        end
      end

      context 'when user is not an admin' do
        let(:current_user) { create(:user) }

        it 'raises not found' do
          expect { service.find_or_create_project(current_user) }.to raise_error(ActiveRecord::RecordNotFound)
        end
      end
    end
  end

  describe '#find_or_create_previous_quarter_report' do
    before do
      travel_to(Date.parse('2025-07-05'))
      create(:idea_status_proposed)
      create(:native_survey_response, project: project, published_at: '2025-05-23')
    end

    context 'when there is no previous quarter report' do
      it 'creates a new report' do
        report = service.find_or_create_previous_quarter_report
        expect(report).to be_present
        expect(report.phase).to eq project.phases.first
        expect(report.year).to eq 2025
        expect(report.quarter).to eq 2
        expect(report.layout).to be_present
      end

      it 'does not create a report when there are no responses' do
        travel_to(Date.parse('2025-10-05'))
        report = service.find_or_create_previous_quarter_report
        expect(report).to be_nil
      end
    end

    context 'when there is an existing previous quarter report' do
      let!(:existing_report) { create(:report, phase: project.phases.first, year: 2025, quarter: 2) }

      it 'returns the existing report' do
        report = service.find_or_create_previous_quarter_report
        expect(report).to eq existing_report
      end
    end
  end

  describe '#widget_questions' do
    let(:form) { create(:custom_form, participation_context: project.phases.first) }
    let!(:first_page) { create(:custom_field_page, resource: form) }
    let!(:first_question) { create(:custom_field_sentiment_linear_scale, resource: form) }
    let!(:conditional_question) { create(:custom_field_sentiment_linear_scale, resource: form) }
    let!(:disabled_question) { create(:custom_field_sentiment_linear_scale, resource: form, enabled: false) }
    let!(:second_question) { create(:custom_field_sentiment_linear_scale, resource: form) }
    let!(:second_page) { create(:custom_field_page, resource: form) }
    let!(:later_question) { create(:custom_field_sentiment_linear_scale, resource: form) }

    before do
      store_field_logic(conditional_question, 'display' => { 'field' => first_question.id, 'op' => 'present' })
    end

    it "returns the first page's questions that are always shown, in the form's order" do
      expect(service.widget_questions).to eq [first_question, second_question]
    end

    it 'returns nothing when the monitor is switched off' do
      SettingsService.new.deactivate_feature! 'community_monitor'

      expect(service.widget_questions).to eq []
    end
  end

  describe '#open_to_visitors?' do
    using RSpec::Parameterized::TableSyntax

    let(:phase) { project.phases.first }
    let(:permission) { phase.permissions.find_by(action: 'posting_idea') }

    where(:situation, :change, :open) do
      'everyone may answer'                    | -> {}                                                                    | true
      'an account is needed'                   | -> { permission.update!(permitted_by: 'users') }                         | true
      'only certain groups may answer'         | -> { permission.update!(permitted_by: 'users', groups: [create(:group)]) } | true
      'only admins may answer'                 | -> { permission.update!(permitted_by: 'admins_moderators') }             | false
      'the monitor takes no responses'         | -> { phase.update!(submission_enabled: false) }                          | false
      'the project is archived'                | -> { project.admin_publication.update!(publication_status: 'archived') } | false
      'the project is not visible to visitors' | -> { project.update!(visible_to: 'admins') }                             | false
      'the monitor is switched off'            | -> { SettingsService.new.deactivate_feature! 'community_monitor' }       | false
    end

    with_them do
      it "is #{params[:open]} when #{params[:situation]}" do
        instance_exec(&change)

        expect(service.open_to_visitors?).to be open
      end
    end
  end
end
