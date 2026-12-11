# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Deleted survey responses' do
  explanation <<~EXPLANATION
    Survey responses deleted from the manager wait in a bin for 30 days, where the
    project's moderators can restore them or delete them for good. After 30 days
    they are deleted for good. Until then they are gone from every list, count,
    result and export.
  EXPLANATION

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
  end

  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:user) { create(:project_moderator, projects: [project]) }
  let(:response_attributes) { { project: project, creation_phase: phase, title_multiloc: {}, body_multiloc: {} } }
  let!(:binned) { create_list(:native_survey_response, 2, **response_attributes) }
  let!(:kept) { create(:native_survey_response, **response_attributes) }
  let(:scope_params) { { projects: [project.id], phase: phase.id, transitive: false, survey_responses: true } }

  before { binned.each { |response| response.move_to_bin!(user) } }

  get 'web_api/v1/ideas' do
    parameter :deleted, 'List the inputs in the bin instead, for the moderators of their project.', required: false

    example 'List the deleted survey responses of a phase' do
      do_request(**scope_params, deleted: true)

      assert_status 200
      expect(response_data.pluck(:id)).to match_array binned.map(&:id)
      expect(response_data.first.dig(:attributes, :restorable_until)).to be_present
    end

    example 'Leave the deleted responses out of the list', document: false do
      do_request(**scope_params)

      expect(response_data.pluck(:id)).to eq [kept.id]
      expect(response_data.first[:attributes]).not_to have_key(:deleted_at)
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      example '[error] List nothing from the bin', document: false do
        do_request(projects: [project.id], deleted: true)

        assert_status 200
        expect(response_data).to be_empty
      end
    end

    context 'for a moderator of another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example '[error] List nothing from the bin', document: false do
        do_request(**scope_params, deleted: true)

        expect(response_data).to be_empty
      end
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    example 'Count the responses in and out of the bin', document: false do
      do_request(**scope_params)
      expect(json_response_body.dig(:data, :attributes, :total)).to eq 1

      do_request(**scope_params, deleted: true)
      expect(json_response_body.dig(:data, :attributes, :total)).to eq 2
    end
  end

  get 'web_api/v1/ideas/:id' do
    let(:id) { binned.first.id }

    example_request 'Get a deleted survey response' do
      assert_status 200
      expect(response_data.dig(:attributes, :deleted_at)).to be_present
    end

    context 'for its author' do
      let(:user) { create(:user) }

      before { binned.first.update_columns(author_id: user.id) }

      example_request '[error] Get a deleted survey response', document: false do
        assert_status 401
      end
    end
  end

  post 'web_api/v1/ideas/:id/restore' do
    let(:id) { binned.first.id }

    example_request 'Restore a deleted survey response' do
      assert_status 200
      expect(Idea.exists?(id)).to be true
      expect(phase.reload.ideas_count).to eq 2
    end

    context 'for a moderator of another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] Restore a deleted survey response', document: false do
        assert_status 401
        expect(Idea.exists?(id)).to be false
      end
    end

    context 'with a response that is not in the bin' do
      let(:id) { kept.id }

      example_request '[error] Restore a response that is not deleted', document: false do
        assert_status 404
      end
    end
  end

  post 'web_api/v1/ideas/bulk_restore' do
    parameter :ids, 'The ids of the deleted inputs to restore. When one of them cannot be restored, none are.', required: true

    let(:ids) { binned.map(&:id) }

    example_request 'Restore several deleted survey responses' do
      assert_status 200
      expect(Idea.where(id: ids).count).to eq 2
    end

    describe 'with a response that is not in the bin' do
      let(:ids) { [binned.first.id, kept.id] }

      example_request '[error] Restore nothing', document: false do
        assert_status 404
        expect(Idea.deleted.count).to eq 2
      end
    end
  end

  delete 'web_api/v1/ideas/:id/destroy_permanently' do
    let(:id) { binned.first.id }

    example_request 'Delete a deleted survey response for good' do
      assert_status 200
      expect(Idea.with_deleted.exists?(id)).to be false
    end

    context 'with a response that is not in the bin' do
      let(:id) { kept.id }

      example_request '[error] Delete a response for good without the bin', document: false do
        assert_status 404
        expect(Idea.exists?(id)).to be true
      end
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      example_request '[error] Delete a response for good', document: false do
        assert_status 401
        expect(Idea.deleted.exists?(id)).to be true
      end
    end
  end

  delete 'web_api/v1/ideas/bulk_destroy_permanently' do
    parameter :ids, 'The ids of the deleted inputs to delete for good. When one of them cannot be deleted, none are.', required: true

    let(:ids) { binned.map(&:id) }

    example_request 'Delete several deleted survey responses for good' do
      assert_status 200
      expect(Idea.with_deleted.where(id: ids)).to be_empty
    end
  end

  delete 'web_api/v1/phases/:phase_id/inputs' do
    let(:phase_id) { phase.id }
    let(:user) { create(:admin) }

    example_request 'Deleting all inputs of a phase also empties its bin', document: false do
      assert_status 200
      expect(Idea.with_deleted.where(creation_phase: phase)).to be_empty
    end
  end
end
