# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  explanation 'Where a survey response came from, recorded when the response is created.'

  before do
    header 'Content-Type', 'application/json'
    create(:idea_status_proposed)
  end

  post 'web_api/v1/phases/:phase_id/inputs' do
    with_options scope: :idea do
      parameter :publication_status, 'Draft or published'
      parameter :custom_field_name1, 'A value for one custom field'
      parameter :title_multiloc, 'Multi-locale field with the idea title'
      parameter :body_multiloc, 'Multi-locale field with the idea body'
    end
    with_options scope: :source do
      parameter :entry_point, "How the survey was opened. One of #{IdeaSource::ENTRY_POINTS.join(', ')}"
      parameter :referrer_domain, 'Host name of the site the visit came from'
      parameter :utm_campaign, 'Campaign tag of the link the visit started on'
    end

    let(:phase_id) { phase.id }
    let(:created_idea) { Idea.find(response_data[:id]) }

    context 'in a community monitor survey phase open to everyone, with the duplicate check on' do
      let(:phase) do
        create(:community_monitor_survey_phase, with_permissions: true).tap do |phase|
          phase.permissions.find_by(action: 'posting_idea').update!(permitted_by: 'everyone', everyone_tracking_enabled: true)
        end
      end
      let(:form) { create(:custom_form, participation_context: phase) }
      let!(:text_field) { create(:custom_field_text, key: 'custom_field_name1', required: true, resource: form) }
      let(:custom_field_name1) { 'test value' }

      context 'when a source is sent' do
        let(:entry_point) { 'popup_on_visit' }
        let(:referrer_domain) { 'www.op-online.de' }
        let(:utm_campaign) { 'newsletter-dec' }

        example_request 'Create a survey response with its source' do
          assert_status 201
          expect(created_idea.idea_source).to have_attributes(
            entry_point: 'popup_on_visit', referrer_domain: 'www.op-online.de', utm_campaign: 'newsletter-dec'
          )
          expect(response_body).not_to include('op-online')
          # The duplicate check marks the response as before.
          expect(created_idea.author_hash).to be_present
        end
      end

      context 'when no source is sent' do
        example_request 'Create a survey response without a source', document: false do
          assert_status 201
          expect(created_idea.idea_source).to be_nil
        end
      end
    end

    context 'in an ideation phase' do
      before { header_token_for create(:user) }

      let(:phase) { create(:single_phase_ideation_project).phases.first }
      let(:idea) { build(:idea) }
      let(:title_multiloc) { idea.title_multiloc }
      let(:body_multiloc) { idea.body_multiloc }
      let(:publication_status) { 'published' }
      let(:entry_point) { 'direct_link' }

      example_request 'Store no source for an idea', document: false do
        assert_status 201
        expect(created_idea.idea_source).to be_nil
      end
    end
  end
end
