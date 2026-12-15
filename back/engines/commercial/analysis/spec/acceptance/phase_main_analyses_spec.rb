# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase main analysis' do
  explanation 'The analysis that covers all inputs of a phase, whose tags Auto-tag sets from the input manager.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:phase_id) { phase.id }
  let(:user) { create(:project_moderator, projects: [project]) }

  get 'web_api/v1/phases/:phase_id/main_analysis' do
    example 'Get the main analysis of a phase' do
      analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin))

      do_request

      assert_status 200
      expect(json_response_body[:data]).to eq({ id: analysis.id, type: 'analysis' })
    end

    example_request 'Get no main analysis when the phase has none', document: false do
      assert_status 200
      expect(json_response_body[:data]).to be_nil
      expect(Analysis::Analysis.count).to eq 0
    end

    context 'for a moderator of another project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Get the main analysis of a phase', document: false do
        assert_status 401
      end
    end
  end

  post 'web_api/v1/phases/:phase_id/main_analysis' do
    example 'Create the main analysis of a phase' do
      do_request

      assert_status 200
      analysis = Analysis::Analysis.sole
      expect(json_response_body[:data]).to eq({ id: analysis.id, type: 'analysis' })
      expect(analysis).to have_attributes(project:, main_custom_field: nil)
    end

    example 'Find the main analysis a phase has', document: false do
      analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin))

      do_request

      assert_status 200
      expect(json_response_body.dig(:data, :id)).to eq analysis.id
      expect(Analysis::Analysis.count).to eq 1
    end

    context 'for a survey phase without a question an analysis can read' do
      let(:phase) { create(:native_survey_phase) }
      let(:user) { create(:admin) }

      before { create(:custom_form, participation_context: phase) }

      example_request '[error] Create the main analysis of a phase', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'no_analysis'
      end
    end

    context 'as a resident' do
      let(:user) { create(:user) }

      example_request '[error] Create the main analysis of a phase', document: false do
        assert_status 401
        expect(Analysis::Analysis.count).to eq 0
      end
    end
  end
end
