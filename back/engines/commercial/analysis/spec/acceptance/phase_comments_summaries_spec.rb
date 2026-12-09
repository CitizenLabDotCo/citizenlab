# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase comments summaries' do
  explanation 'The AI summary of the comments on an input, from the input manager: the comments summary of the analysis that covers the phase.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:idea) { create(:idea, project:, phases: [phase]) }
  let!(:comments) { create_list(:comment, 2, idea:) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }
  let(:phase_id) { phase.id }
  let(:input_id) { idea.id }

  post 'web_api/v1/phases/:phase_id/inputs/:input_id/comments_summary' do
    example 'Summarize the comments, on the analysis that covers the phase' do
      expect { do_request }.to have_enqueued_job(Analysis::CommentsSummarizationJob)

      expect(status).to eq 201
      analysis = Analysis::MainAnalysisFinder.new(phase).find
      summary = Analysis::CommentsSummary.find(response_data[:id])
      expect(summary.analysis).to eq analysis
      expect(response_data[:attributes]).to include(summary: nil, comments_count: 2)
      expect(json_response_body[:included].pluck(:id)).to include(summary.background_task.id)
    end

    example '[Error] Refuse a new summary while the last one is made' do
      do_request
      do_request

      expect(status).to eq 422
      expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'previous_task_not_yet_finished'
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:user) }

      example_request '[Error] Refuse a resident' do
        expect(status).to eq 401
      end
    end
  end

  get 'web_api/v1/phases/:phase_id/inputs/:input_id/comments_summary' do
    let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator) }
    let!(:summary) do
      create(
        :comments_summary,
        idea:,
        comments_ids: comments.map(&:id),
        background_task: create(:comments_summarization_task, analysis:)
      )
    end

    example_request 'Get the latest summary of the comments' do
      expect(status).to eq 200
      expect(response_data[:id]).to eq summary.id
      expect(response_data[:attributes]).to include(comments_count: 2)
    end

    context 'when the comments were never summarized' do
      let!(:summary) { nil }

      example '[Error] Not found' do
        analysis
        do_request
        expect(status).to eq 404
      end
    end
  end
end
