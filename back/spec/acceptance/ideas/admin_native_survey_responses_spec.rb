# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  explanation 'Inputs posted by admins: native survey responses.'

  let(:user) { create(:admin) }

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
  end

  get 'web_api/v1/ideas/:id' do
    let(:project) { create(:project_with_active_native_survey_phase) }
    let(:creation_phase) { project.phases.first }
    let!(:input) do
      create(
        :idea,
        author: user,
        project: project,
        creation_phase: creation_phase,
        phases: [creation_phase]
      )
    end
    let(:id) { input.id }

    example_request 'Get one input by id' do
      assert_status 200
      expect(response_data[:id]).to eq input.id
    end
  end

  get 'web_api/v1/ideas/by_slug/:slug' do
    let(:project) { create(:project_with_active_native_survey_phase) }
    let(:creation_phase) { project.phases.first }
    let!(:input) do
      create(
        :idea,
        author: user,
        project: project,
        creation_phase: creation_phase,
        phases: [creation_phase]
      )
    end
    let(:slug) { input.slug }

    example_request 'Get one input by slug' do
      assert_status 200
      expect(response_data[:id]).to eq input.id
    end
  end

  shared_context 'with the responses of a survey phase' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:survey_phase) { project.phases.first }
    let(:form) { create(:custom_form, participation_context: survey_phase) }
    let(:field) { create(:custom_field_text, resource: form, key: 'wish') }
    let(:response_attributes) do
      { project: project, creation_phase: survey_phase, title_multiloc: {}, body_multiloc: {} }
    end
    let!(:bicycles) do
      create(:native_survey_response, **response_attributes, custom_field_answers: [
        build(:custom_field_answer, custom_field: field, value: 'More bicycle lanes')
      ])
    end
    let!(:cars) do
      create(:native_survey_response, **response_attributes, custom_field_answers: [
        build(:custom_field_answer, custom_field: field, value: 'Fewer cars')
      ])
    end

    let(:phase) { survey_phase.id }
    let(:transitive) { false }
    let(:survey_responses) { true }

    before do
      create(:native_survey_response, **response_attributes, publication_status: 'draft')
      create(:idea, project: create(:single_phase_ideation_project))
    end
  end

  get 'web_api/v1/ideas' do
    parameter :phase, 'Filter by project phase', required: false
    parameter :transitive, 'Filter by transitive (true) or non-transitive (false) inputs', required: false
    parameter :survey_responses, 'With true, transitive false and a survey phase, list its responses (for moderators of its project)', required: false
    parameter :search, 'Filter by searching in title and body, or in the answers of survey responses', required: false

    include_context 'with the responses of a survey phase'

    example_request 'List the submitted responses of a survey phase' do
      assert_status 200
      expect(response_data.pluck(:id)).to contain_exactly(bicycles.id, cars.id)

      listed = response_data.find { |input| input[:id] == bicycles.id }
      expect(listed.dig(:attributes, :wish)).to eq 'More bicycle lanes'
    end

    example '[error] List no survey responses without asking for them' do
      do_request(survey_responses: nil)

      assert_status 200
      expect(response_data).to be_empty
    end

    example 'Search the responses of a survey phase by their answers' do
      do_request(search: 'bicycle')

      assert_status 200
      expect(response_data.pluck(:id)).to eq [bicycles.id]
    end

    context 'when moderating the project' do
      let(:user) { create(:project_moderator, projects: [project]) }

      example_request 'List the responses of a survey phase' do
        assert_status 200
        expect(response_data.pluck(:id)).to contain_exactly(bicycles.id, cars.id)
      end

      example '[error] List no survey responses as a moderator without asking for them' do
        do_request(survey_responses: nil)

        assert_status 200
        expect(response_data).to be_empty
      end
    end

    context 'when moderating another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] List the responses of a survey phase in a project one does not moderate' do
        assert_status 200
        expect(response_data).to be_empty
      end
    end

    context 'when a resident who answered' do
      let(:user) { create(:user) }

      before { create(:native_survey_response, **response_attributes, author: user) }

      example_request '[error] List the responses of a survey phase as a resident' do
        assert_status 200
        expect(response_data).to be_empty
      end
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    parameter :phase, 'Filter by project phase', required: false
    parameter :transitive, 'Filter by transitive (true) or non-transitive (false) inputs', required: false
    parameter :survey_responses, 'With true, transitive false and a survey phase, count its responses (for moderators of its project)', required: false
    parameter :search, 'Filter by searching in title and body, or in the answers of survey responses', required: false

    include_context 'with the responses of a survey phase'

    example_request 'Count the submitted responses of a survey phase' do
      assert_status 200
      expect(response_data.dig(:attributes, :total)).to eq 2
    end

    example '[error] Count no survey responses without asking for them' do
      do_request(survey_responses: nil)

      assert_status 200
      expect(response_data.dig(:attributes, :total)).to eq 0
    end

    example 'Count the responses of a survey phase that match a search' do
      do_request(search: 'cars')

      assert_status 200
      expect(response_data.dig(:attributes, :total)).to eq 1
    end

    context 'when moderating another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] Count the responses of a survey phase in a project one does not moderate' do
        assert_status 200
        expect(response_data.dig(:attributes, :total)).to eq 0
      end
    end
  end

  post 'web_api/v1/phases/:phase_id/inputs' do
    with_options scope: :idea do
      parameter :custom_field_name1, 'A value for one custom field'
    end
    ValidationErrorHelper.new.error_fields(self, Idea)

    let(:phase_id) { phase.id }
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:custom_field) do
      create(
        :custom_field,
        resource: custom_form,
        key: 'custom_field_name1',
        enabled: true,
        title_multiloc: { 'en' => 'What is your favourite pet?' },
        description_multiloc: { 'en' => 'Enter one pet.' }
      )
    end
    let(:custom_field_name1) { 'Cat' }

    shared_examples 'creates the input in the phase' do
      example_request 'Create an input' do
        assert_status 201
        json_response = json_parse response_body
        expect(json_response.dig(:data, :relationships, :project, :data, :id)).to eq project.id
        inputs = project.reload.ideas
        expect(inputs.size).to eq 1
        input = inputs.first
        expect(input.phase_ids).to eq [phase.id]
        expect(input.custom_field_answers.pluck(:key, :value)).to eq [%w[custom_field_name1 Cat]]
        expect(input.creation_phase_id).to eq phase.id
      end
    end

    context 'in an active native survey phase' do
      let(:project) { create(:project_with_active_native_survey_phase) }
      let(:phase) { project.phases.first }

      include_examples 'creates the input in the phase'
    end

    context 'in a future native survey phase' do
      let(:project) { create(:project_with_active_and_future_native_survey_phase) }
      let(:phase) { project.phases.last }

      include_examples 'creates the input in the phase'
    end

    context 'in a future native survey phase without any active phase' do
      let(:project) { create(:project_with_future_native_survey_phase) }
      let(:phase) { project.phases.first }

      include_examples 'creates the input in the phase'
    end
  end

  patch 'web_api/v1/ideas/:id' do
    with_options scope: :idea do
      parameter :project_id, 'The identifier of the project that hosts the input', required: true
      parameter :custom_field_name1, 'A value for one custom field'
    end
    ValidationErrorHelper.new.error_fields(self, Idea)
    let(:creation_phase) { nil }
    let!(:input) do
      create(
        :idea,
        author: user,
        project: project,
        custom_field_answers: [build(:custom_field_answer, custom_field:, value: 'Cat')],
        creation_phase: creation_phase,
        phases: [creation_phase].compact
      )
    end
    let(:id) { input.id }
    let(:project_id) { project.id }
    let(:custom_field_name1) { 'Dog' }
    let!(:custom_field) do
      create(
        :custom_field,
        resource: custom_form,
        key: 'custom_field_name1',
        enabled: true,
        title_multiloc: { 'en' => 'What is your favourite pet?' },
        description_multiloc: { 'en' => 'Enter one pet.' }
      )
    end

    context 'in a native survey phase' do
      let(:project) { create(:project_with_active_native_survey_phase) }
      let(:active_phase) { project.phases.first }
      let(:custom_form) { create(:custom_form, participation_context: active_phase) }
      let(:creation_phase) { active_phase }

      example_request '[error] Trying to update an input' do
        assert_status 401
        json_response = json_parse(response_body)
        expect(json_response).to eq({ errors: { base: [{ error: 'Unauthorized!' }] } })
      end
    end

    context 'without active participation context' do
      let(:project) { create(:project_with_past_and_future_native_survey_phase) }
      let(:past_phase) { project.phases.first }
      let(:custom_form) { create(:custom_form, participation_context: past_phase) }
      let(:creation_phase) { past_phase }

      example_request '[error] Trying to update an input' do
        assert_status 401
        json_response = json_parse(response_body)
        expect(json_response).to eq({ errors: { base: [{ error: 'Unauthorized!' }] } })
      end
    end
  end
end
