# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Likely spam' do
  explanation 'Inputs that look like spam, such as repeated or random text. Only moderators of the project see these signals.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }
  let(:idea_attributes) { { project:, phases: [phase], body_multiloc: { 'en' => '<p>Cheap watches at my shop</p>' } } }
  let!(:original) { create(:idea, **idea_attributes, published_at: 2.hours.ago) }
  let!(:copy) { create(:idea, **idea_attributes, published_at: 1.hour.ago) }
  let!(:other) { create(:idea, project:, phases: [phase], title_multiloc: { 'en' => 'More benches in the park' }) }

  post 'web_api/v1/phases/:phase_id/spam_checks' do
    let(:phase_id) { phase.id }

    example_request 'Check the inputs of a phase for likely spam' do
      assert_status 200
      expect(response_data.dig(:attributes, :likely_spam_count)).to eq 1
      expect(copy.reload.spam_check.reasons).to eq ['duplicate']
    end

    context 'for a moderator of another project' do
      let(:user) { create(:project_moderator) }

      example_request 'Checking is not allowed', document: false do
        assert_status 401
        expect(IdeaSpamCheck.count).to eq 0
      end
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      example_request 'Checking is not allowed', document: false do
        assert_status 401
      end
    end
  end

  patch 'web_api/v1/ideas/spam_checks/dismiss' do
    parameter :ids, 'The ids of the inputs to mark as not spam. When one of them cannot be changed, none are.', required: true

    let(:ids) { [copy.id] }

    before { LikelySpamService.new.scan!(phase) }

    example_request 'Mark inputs as not spam' do
      assert_status 204
      expect(copy.reload.spam_check).not_to be_likely_spam
    end

    example 'A new check does not flag them again for the same reasons', document: false do
      do_request
      LikelySpamService.new.scan!(phase)

      expect(copy.reload.spam_check).not_to be_likely_spam
    end

    context 'with an input of another project' do
      let(:ids) { [copy.id, create(:idea).id] }

      example_request 'Nothing is changed', document: false do
        assert_status 401
        expect(copy.reload.spam_check).to be_likely_spam
      end
    end

    context 'with an unknown input' do
      let(:ids) { [copy.id, SecureRandom.uuid] }

      example_request 'Nothing is changed', document: false do
        assert_status 404
        expect(copy.reload.spam_check).to be_likely_spam
      end
    end
  end

  get 'web_api/v1/ideas' do
    parameter :likely_spam, 'Filter to likely spam in moderatable projects', required: false

    let(:likely_spam) { true }

    before { LikelySpamService.new.scan!(phase) }

    example_request 'List the inputs that are likely spam, with the reasons' do
      assert_status 200
      expect(response_data.pluck(:id)).to eq [copy.id]
      expect(response_data.dig(0, :attributes)).to include(likely_spam: true, spam_reasons: ['duplicate'])
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      example_request 'Nothing is likely spam', document: false do
        assert_status 200
        expect(response_data).to be_empty
      end
    end
  end

  get 'web_api/v1/ideas/:id' do
    let(:id) { copy.id }

    before { LikelySpamService.new.scan!(phase) }

    context 'for a resident' do
      let(:user) { create(:user) }

      example_request 'The spam signals are left out', document: false do
        assert_status 200
        expect(response_data[:attributes]).not_to include(:likely_spam, :spam_reasons)
      end
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    let(:projects) { [project.id] }
    let(:phase_param) { phase.id }

    before { LikelySpamService.new.scan!(phase) }

    example 'Count likely spam for a moderator, ignoring the likely spam filter' do
      do_request(projects:, phase: phase.id, likely_spam: true)

      assert_status 200
      attributes = response_data[:attributes]
      expect(attributes[:likely_spam]).to eq 1
      expect(attributes[:total]).to eq 1
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      example 'Leave out the likely spam count', document: false do
        do_request(projects:, phase: phase.id)

        assert_status 200
        expect(response_data[:attributes]).not_to have_key(:likely_spam)
      end
    end
  end
end
