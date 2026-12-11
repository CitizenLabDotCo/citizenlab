# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  explanation 'Delete several inputs at once: ideas, proposals or survey responses.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
    # The bin comes with the redesigned Manage view.
    SettingsService.new.activate_feature!('project_backoffice_redesign')
  end

  delete 'web_api/v1/ideas/bulk_destroy' do
    parameter :ids, 'The ids of the inputs to delete. When one of them cannot be deleted, none are.', required: true

    let(:survey_project) { create(:single_phase_native_survey_project) }
    let(:survey_phase) { survey_project.phases.first }
    let(:response_attributes) do
      { project: survey_project, creation_phase: survey_phase, title_multiloc: {}, body_multiloc: {} }
    end
    let!(:deleted_responses) { create_list(:native_survey_response, 2, **response_attributes) }
    let!(:kept_response) { create(:native_survey_response, **response_attributes) }
    let(:ids) { deleted_responses.map(&:id) }
    let(:user) { create(:admin) }

    def survey_response_count
      client.get(
        '/web_api/v1/ideas/filter_counts',
        { projects: [survey_project.id], phase: survey_phase.id, transitive: false, survey_responses: true },
        headers
      )
      json_parse(response_body).dig(:data, :attributes, :total)
    end

    example_request 'Delete several survey responses, which go to the bin' do
      assert_status 200
      expect(Idea.where(id: ids)).to be_empty
      expect(Idea.deleted.where(id: ids, deleted_by: user).count).to eq 2
      expect(Idea.exists?(kept_response.id)).to be true
    end

    example 'Deleted survey responses leave the survey results and the counts', document: false do
      do_request

      expect(Surveys::ResultsGenerator.new(survey_phase).generate_results[:totalSubmissions]).to eq 1
      expect(survey_response_count).to eq 1
    end

    example 'Logs a moved to bin activity for each survey response', document: false do
      expect { do_request }.to have_enqueued_job(LogActivityJob).with(anything, 'moved_to_bin', user, anything, anything).exactly(2).times
    end

    describe 'with ideas from an ideation phase' do
      let(:ideation_project) { create(:single_phase_ideation_project) }
      let(:ideas) { create_list(:idea, 2, project: ideation_project, phases: ideation_project.phases) }
      let!(:comment) { create(:comment, idea: ideas.first) }
      let(:ids) { ideas.map(&:id) }

      example_request 'Delete several ideas at once, which go to the bin with their comments' do
        assert_status 200
        expect(Idea.deleted.where(id: ids, deleted_by: user).count).to eq 2
        expect(Comment.exists?(comment.id)).to be true
        expect(ideation_project.reload.ideas_count).to eq 0
        expect(ideation_project.comments_count).to eq 0
      end
    end

    context 'without the redesigned Manage view, which shows the bin' do
      before { SettingsService.new.deactivate_feature!('project_backoffice_redesign') }

      example_request 'Delete several survey responses at once', document: false do
        assert_status 200
        expect(Idea.with_deleted.where(id: ids)).to be_empty
      end
    end

    describe 'with voting options' do
      let(:voting_project) { create(:single_phase_budgeting_project) }
      let(:options) { create_list(:idea, 2, project: voting_project, phases: voting_project.phases) }
      let(:ids) { options.map(&:id) }

      example_request 'Delete several voting options at once, which skip the bin', document: false do
        assert_status 200
        expect(Idea.with_deleted.where(id: ids)).to be_empty
      end
    end

    describe 'with an id that does not exist' do
      let(:ids) { [deleted_responses.first.id, SecureRandom.uuid] }

      example_request '[error] Delete nothing when one input cannot be found', document: false do
        assert_status 404
        expect(Idea.exists?(deleted_responses.first.id)).to be true
      end
    end

    describe 'without ids' do
      let(:ids) { [] }

      example '[error] Delete nothing without ids', document: false do
        expect { do_request }.to raise_error(ActionController::ParameterMissing)
      end
    end

    context 'when moderating the project' do
      let(:user) { create(:project_moderator, projects: [survey_project]) }

      example_request 'Delete several survey responses as a project moderator' do
        assert_status 200
        expect(Idea.where(id: ids)).to be_empty
      end

      describe 'with an input of a project one does not moderate' do
        let(:other_input) { create(:idea) }
        let(:ids) { [deleted_responses.first.id, other_input.id] }

        example_request '[error] Delete nothing when one input is in another project', document: false do
          assert_status 401
          expect(Idea.where(id: ids).count).to eq 2
        end
      end
    end

    context 'when moderating another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] Delete survey responses in a project one does not moderate' do
        assert_status 401
        expect(Idea.where(id: ids).count).to eq 2
      end
    end

    context 'when a resident' do
      let(:user) { create(:user) }

      example_request '[error] Delete the survey responses of others as a resident' do
        assert_status 401
        expect(Idea.where(id: ids).count).to eq 2
      end
    end
  end
end
