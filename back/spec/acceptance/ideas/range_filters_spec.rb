# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  before { header 'Content-Type', 'application/json' }

  let(:project) { create(:single_phase_ideation_project) }
  let!(:quiet_idea) { create(:idea, project:, phases: project.phases, published_at: 40.days.ago) }
  let!(:busy_idea) { create(:idea, project:, phases: project.phases, published_at: 2.days.ago) }

  before do
    quiet_idea.update_columns(likes_count: 1, dislikes_count: 0, comments_count: 0)
    busy_idea.update_columns(likes_count: 4, dislikes_count: 3, comments_count: 5)
  end

  get 'web_api/v1/ideas' do
    parameter :published_at_from, 'Filter to inputs published on or after this date (YYYY-MM-DD, whole day) or time (ISO 8601)', required: false
    parameter :published_at_to, 'Filter to inputs published on or before this date (YYYY-MM-DD, whole day) or before this time (ISO 8601)', required: false
    parameter :reactions_from, 'Filter to inputs with at least this many reactions (likes + dislikes)', required: false
    parameter :reactions_to, 'Filter to inputs with at most this many reactions (likes + dislikes)', required: false
    parameter :comments_from, 'Filter to inputs with at least this many comments', required: false
    parameter :comments_to, 'Filter to inputs with at most this many comments', required: false

    example 'List the inputs published in a date range', document: false do
      do_request(projects: [project.id], published_at_from: 7.days.ago.to_date.iso8601, published_at_to: Time.zone.today.iso8601)

      assert_status 200
      expect(response_data.pluck(:id)).to eq [busy_idea.id]
    end

    example 'List the inputs with more than 6 reactions', document: false do
      do_request(projects: [project.id], reactions_from: 7)

      assert_status 200
      expect(response_data.pluck(:id)).to eq [busy_idea.id]
    end

    example 'List the inputs with fewer than 5 comments', document: false do
      do_request(projects: [project.id], comments_to: 4)

      assert_status 200
      expect(response_data.pluck(:id)).to eq [quiet_idea.id]
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    example 'Count the inputs published since a time', document: false do
      do_request(projects: [project.id], published_at_from: 30.days.ago.iso8601)

      assert_status 200
      expect(response_data.dig(:attributes, :total)).to eq 1
    end
  end
end
