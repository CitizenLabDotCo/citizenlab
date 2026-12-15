# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase auto tags' do
  explanation 'The tags of the main analysis of a phase, which Auto-tag puts on its inputs, ' \
              'with the taggings of the inputs the input manager shows.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:phase_id) { phase.id }
  let(:user) { create(:project_moderator, projects: [project]) }

  get 'web_api/v1/phases/:phase_id/auto_tags' do
    parameter :idea_ids, 'The inputs to send the taggings of, such as those on the current page', required: false

    context 'with a main analysis' do
      let!(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin)) }
      let!(:cycling) { create(:tag, analysis:, tag_type: 'nlp_topic', name: 'Cycling') }
      let!(:positive) { create(:tag, analysis:, tag_type: 'sentiment', name: 'Positive') }
      let(:idea1) { create(:idea, project:, phases: [phase]) }
      let(:idea2) { create(:idea, project:, phases: [phase]) }
      let!(:tagging1) { create(:tagging, tag: cycling, input: idea1) }
      let!(:tagging2) { create(:tagging, tag: cycling, input: idea2) }
      let!(:tagging3) { create(:tagging, tag: positive, input: idea2) }
      let(:idea_ids) { [idea1.id] }

      example_request 'List the auto tags of a phase, with the taggings of some inputs' do
        assert_status 200
        expect(response_data).to eq [
          { id: cycling.id, type: 'auto_tag', attributes: { name: 'Cycling', tag_type: 'nlp_topic', total_count: 2 } },
          { id: positive.id, type: 'auto_tag', attributes: { name: 'Positive', tag_type: 'sentiment', total_count: 1 } }
        ]
        expect(json_response_body[:meta]).to eq(
          analysis_id: analysis.id,
          taggings: [{ id: tagging1.id, input_id: idea1.id, tag_id: cycling.id }]
        )
      end

      example 'List no taggings when no inputs are given', document: false do
        do_request(idea_ids: nil)

        assert_status 200
        expect(response_data.size).to eq 2
        expect(json_response_body.dig(:meta, :taggings)).to eq []
      end

      example 'Leave out the taggings of tags from another analysis', document: false do
        other_tag = create(:tag, analysis: create(:analysis, project:))
        create(:tagging, tag: other_tag, input: idea1)

        do_request

        assert_status 200
        expect(response_data.pluck(:id)).not_to include(other_tag.id)
        expect(json_response_body.dig(:meta, :taggings).pluck(:tag_id)).to eq [cycling.id]
      end
    end

    example_request 'List no auto tags when the phase has no main analysis', document: false do
      assert_status 200
      expect(response_data).to eq []
      expect(json_response_body[:meta]).to eq(analysis_id: nil, taggings: [])
    end

    context 'for a moderator of another project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] List the auto tags of a phase', document: false do
        assert_status 401
      end
    end

    context 'as a resident' do
      let(:user) { create(:user) }

      example_request '[error] List the auto tags of a phase', document: false do
        assert_status 401
      end
    end
  end
end
