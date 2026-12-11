# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  before { header 'Content-Type', 'application/json' }

  let(:project) { create(:single_phase_ideation_project) }
  let!(:old_idea) { create(:idea, project:, phases: project.phases, published_at: 10.days.ago) }
  let!(:new_idea) { create(:idea, project:, phases: project.phases, published_at: 1.day.ago) }
  let(:since) { 7.days.ago.iso8601 }

  before do
    create(:comment, idea: old_idea, created_at: 2.days.ago)
    create(:comment, idea: old_idea, created_at: 3.days.ago)
    create(:comment, idea: new_idea, created_at: 9.days.ago)
    create(:comment, idea: new_idea, created_at: 1.day.ago, publication_status: 'deleted')
  end

  get 'web_api/v1/ideas' do
    parameter :published_after, 'Filter to inputs published since this time (ISO 8601)', required: false
    parameter :commented_after, 'Filter to inputs with a published comment posted since this time (ISO 8601)', required: false

    example 'List the inputs published since a time', document: false do
      do_request(projects: [project.id], published_after: since)

      assert_status 200
      expect(response_data.pluck(:id)).to eq [new_idea.id]
    end

    example 'List the inputs commented on since a time', document: false do
      do_request(projects: [project.id], commented_after: since)

      assert_status 200
      expect(response_data.pluck(:id)).to eq [old_idea.id]
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    example 'Count the comments posted since a time on the inputs', document: false do
      do_request(projects: [project.id], commented_after: since)

      assert_status 200
      expect(response_data.dig(:attributes, :total)).to eq 1
      expect(response_data.dig(:attributes, :new_comments)).to eq 2
    end

    example 'Leave the comment count out without a time', document: false do
      do_request(projects: [project.id])

      expect(response_data[:attributes]).not_to have_key(:new_comments)
    end
  end
end
