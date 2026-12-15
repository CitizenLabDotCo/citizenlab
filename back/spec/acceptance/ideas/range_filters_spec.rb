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

  context 'with an input in prescreening' do
    # Submitted 3 days ago, not yet published: its date is the submission's.
    let!(:screened_idea) do
      create(:idea, project:, phases: project.phases, publication_status: 'submitted').tap do |idea|
        idea.update_columns(published_at: nil, submitted_at: 3.days.ago)
      end
    end

    before { header_token_for create(:admin) }

    get 'web_api/v1/ideas' do
      example 'List the inputs of the past week, the one in prescreening included', document: false do
        do_request(projects: [project.id], published_at_from: 7.days.ago.iso8601)

        assert_status 200
        expect(response_data.pluck(:id)).to contain_exactly(busy_idea.id, screened_idea.id)
      end

      example 'List the inputs that are new since a time, the one in prescreening included', document: false do
        do_request(projects: [project.id], published_after: 7.days.ago.iso8601)

        assert_status 200
        expect(response_data.pluck(:id)).to contain_exactly(busy_idea.id, screened_idea.id)
      end
    end

    get 'web_api/v1/ideas/filter_counts' do
      example 'Count the inputs of the past week, the one in prescreening included', document: false do
        do_request(projects: [project.id], published_at_from: 7.days.ago.iso8601)

        assert_status 200
        expect(response_data.dig(:attributes, :total)).to eq 2
      end
    end
  end

  # Values a hand-made URL can carry: an array or hash instead of a string, or
  # a count beyond the integer columns. They set no bound, or are clamped.
  describe 'malformed values' do
    let(:malformed) do
      {
        published_at_from: ['x'],
        published_at_to: { a: '2026-01-01' },
        published_after: ['x'],
        commented_after: ['x'],
        reactions_to: '99999999999999999999',
        comments_from: ['1']
      }
    end

    get 'web_api/v1/ideas' do
      example 'Ignore malformed filter values', document: false do
        do_request(projects: [project.id], **malformed)

        assert_status 200
        expect(response_data.pluck(:id)).to contain_exactly(quiet_idea.id, busy_idea.id)
      end

      example 'Match nothing with a lower bound beyond the integer range', document: false do
        do_request(projects: [project.id], reactions_from: '99999999999999999999')

        assert_status 200
        expect(response_data).to be_empty
      end
    end

    get 'web_api/v1/ideas/filter_counts' do
      example 'Count with malformed filter values ignored', document: false do
        do_request(projects: [project.id], **malformed)

        assert_status 200
        expect(response_data.dig(:attributes, :total)).to eq 2
        expect(response_data[:attributes]).not_to have_key(:new_comments)
      end
    end

    get 'web_api/v1/ideas/as_xlsx' do
      before { header_token_for create(:admin) }

      example 'Export with malformed filter values ignored', document: false do
        do_request(projects: [project.id], **malformed)

        assert_status 200
      end
    end
  end
end
