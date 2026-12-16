# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Input review items' do
  explanation 'Messages from other channels wait in a queue, where AI reads them, until a manager adds or discards each input AI proposes from them, or rejects them.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
    SettingsService.new.activate_feature!('analysis')
  end

  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:pet_field) { create(:custom_field_select, :with_options, resource: form, key: 'pet') }
  let!(:story_field) { create(:custom_field_multiline_text, resource: form, key: 'story') }
  let(:phase_id) { phase.id }
  let(:user) { create(:project_moderator, projects: [project]) }

  def answers_of(response)
    CustomFieldValuesTransitionService.new.custom_field_values(response)
  end

  shared_examples 'only for managers of the project, with AI analysis on' do
    context 'as a moderator of another project' do
      let(:user) { create(:project_moderator) }

      example_request 'Not allowed', document: false do
        assert_status 401
      end
    end

    context 'when AI analysis is off' do
      before { SettingsService.new.deactivate_feature!('analysis') }

      example_request 'Not allowed', document: false do
        assert_status 401
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'analysis_disabled'
      end
    end
  end

  get 'web_api/v1/phases/:phase_id/input_review_items' do
    let!(:rejected) { create(:input_review_item, phase:, status: 'rejected', reject_reason: 'spam', raw_text: nil) }
    let!(:pending) { create(:input_review_item, phase:) }
    let!(:elsewhere) { create(:input_review_item) }

    example_request 'List the items of a phase, pending first, with counts' do
      assert_status 200
      expect(response_data.pluck(:id)).to eq [pending.id, rejected.id]
      expect(json_response_body.dig(:meta, :counts)).to eq(pending: 1, approved: 0, rejected: 1)
      expect(response_data.first[:attributes]).to include(raw_text: pending.raw_text, matches_answers: true)
    end

    include_examples 'only for managers of the project, with AI analysis on'
  end

  post 'web_api/v1/phases/:phase_id/input_review_items' do
    with_options scope: :input_review_item do
      parameter :channel, "How it came in. One of #{InputReviewItem::CHANNELS.join(', ')}.", required: true
      parameter :kind, 'structured (one person answering) or group_chat (several contributions).', required: true
      parameter :raw_text, 'The message as it was received.', required: true
      parameter :from_label, 'Who or what it came from. Phone numbers and email addresses are masked.'
    end

    let(:channel) { 'email' }
    let(:kind) { 'structured' }
    let(:raw_text) { 'My cat is called Felix.' }
    let(:from_label) { 'h.jansen@mail.nl' }

    example 'Add a message from another channel' do
      expect { do_request }.to have_enqueued_job(InputReviewAIJob)

      assert_status 201
      expect(response_data[:attributes]).to include(
        channel: 'email', kind: 'structured', raw_text: 'My cat is called Felix.',
        from_label: 'h••••@mail.nl', status: 'pending', ai_status: 'pending'
      )
    end

    context 'without a message' do
      let(:raw_text) { '' }

      example_request 'Not added', document: false do
        assert_status 422
      end
    end

    context 'when the channel is turned off for the phase' do
      before { phase.update!(channels: %w[whatsapp]) }

      example_request '[error] Add a message from a channel that is off', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :channel, 0, :error)).to eq 'disabled_on_phase'
      end
    end

    example 'Keep the messages of a channel turned off later', document: false do
      item = create(:input_review_item, phase:, channel: 'email')
      phase.update!(channels: %w[whatsapp])

      expect(item.reload).to be_valid
    end

    include_examples 'only for managers of the project, with AI analysis on'
  end

  post 'web_api/v1/input_review_items/:id/rerun' do
    let(:item) { create(:input_review_item, phase:, ai_status: 'failed') }
    let(:id) { item.id }

    example 'Read a message with AI again' do
      expect { do_request }.to have_enqueued_job(InputReviewAIJob).with(item)

      assert_status 200
      expect(item.reload.ai_status).to eq 'pending'
    end
  end

  post 'web_api/v1/input_review_items/:id/decide' do
    parameter :decisions, <<~DESC.squish, required: true
      One per proposal decided on: { index, decision: 'add' or 'discard', title, text, answers }. For a message matched
      to the survey, the only proposal (index 0) takes the answers as the manager corrected them, by question key. A
      contribution takes its text, and in an ideation phase its title, as the manager edited them. Either all decisions
      apply, or none.
    DESC

    let(:item) do
      create(:input_review_item, phase:, channel: 'whatsapp', ai_status: 'succeeded',
        ai_result: { answers: { pet: 'option1' }, confidence: { pet: 'high', story: 'none' }, spans: [[0, 5]] })
    end
    let(:id) { item.id }
    let(:decisions) { [{ index: 0, decision: 'add', answers: { pet: 'option2', story: 'Corrected by the manager' } }] }

    example_request 'Add a message matched to the survey as a response' do
      assert_status 200
      response = Idea.find(item.reload.input_ids.sole)
      expect(response).to have_attributes(
        channel: 'whatsapp', author_id: nil, typed_in_by_id: user.id, publication_status: 'published', creation_phase_id: phase.id
      )
      expect(answers_of(response)).to eq('pet' => 'option2', 'story' => 'Corrected by the manager')
      expect(item).to have_attributes(status: 'approved', reviewed_at: be_present)
      expect(response_data[:attributes][:decisions]).to eq('0': { decision: 'added', input_id: response.id })
    end

    example 'Deciding on the last proposal wipes the raw text and AI result, and keeps the created input ids', document: false do
      do_request

      assert_status 200
      expect(item.reload).to have_attributes(raw_text: nil, ai_result: {}, input_ids: [be_present])
      expect(response_data[:attributes]).to include(raw_text: nil, ai_result: {})
    end

    context 'with an answer that does not fit its question' do
      let(:decisions) { [{ index: 0, decision: 'add', answers: { pet: 'dragon' } }] }

      example_request 'Not added', document: false do
        assert_status 422
        expect(item.reload).to be_pending
        expect(Idea.count).to eq 0
      end
    end

    context 'without answers' do
      let(:decisions) { [{ index: 0, decision: 'add', answers: {} }] }

      example_request 'Not added', document: false do
        assert_status 422
      end
    end

    context 'for a group chat' do
      let(:item) do
        create(:input_review_item, phase:, kind: 'group_chat', channel: 'whatsapp', ai_status: 'succeeded',
          raw_text: "Anna: shade please\nMo: open the toilets\nJess: a fountain!",
          ai_result: { contributions: [
            { title: 'Shade', text: 'Add shade.', author_label: 'Anna', spans: [[6, 18]] },
            { title: 'Toilets', text: 'Open the toilets.', author_label: 'Mo', spans: [[23, 39]] },
            { title: 'Fountain', text: 'A water fountain.', author_label: 'Jess', spans: [] }
          ] })
      end
      let(:decisions) do
        [
          { index: 0, decision: 'add', text: 'Add shade sails.' },
          { index: 1, decision: 'discard' }
        ]
      end

      example_request 'Add one contribution as edited and discard another, each as a response to the open question' do
        assert_status 200
        expect(answers_of(Idea.find(item.reload.input_ids.sole))).to eq('story' => 'Add shade sails.')
        expect(item).to have_attributes(status: 'pending', raw_text: be_present)
        expect(response_data[:attributes][:decisions].keys).to eq %i[0 1]
      end

      example 'Deciding on the last contribution approves the item', document: false do
        do_request
        do_request(decisions: [{ index: 2, decision: 'add' }])

        assert_status 200
        expect(item.reload).to have_attributes(status: 'approved', raw_text: nil, ai_result: {})
        expect(Idea.where(id: item.input_ids).map(&:channel)).to eq %w[whatsapp whatsapp]
      end

      example 'Deciding twice on a contribution changes nothing', document: false do
        do_request
        do_request(decisions: [{ index: 2, decision: 'add' }, { index: 1, decision: 'add' }])

        assert_status 422
        expect(json_response_body.dig(:errors, :index, 0, :error)).to eq 'taken'
        expect(item.reload.input_ids.size).to eq 1
      end
    end

    context 'when the item was already rejected' do
      let(:item) { create(:input_review_item, phase:, status: 'rejected', reject_reason: 'spam', raw_text: nil) }

      example_request 'Not decided', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'not_pending'
      end
    end

    include_examples 'only for managers of the project, with AI analysis on'
  end

  post 'web_api/v1/input_review_items/:id/reject' do
    parameter :reject_reason, "Why. One of #{InputReviewItem::REJECT_REASONS.join(', ')}, or none."
    parameter :reject_note, 'More about why.'

    let(:item) { create(:input_review_item, phase:, ai_result: { answers: { pet: 'option1' } }) }
    let(:id) { item.id }
    let(:reject_reason) { 'duplicate' }
    let(:reject_note) { 'Sent twice' }

    example_request 'Reject a message, which wipes it' do
      assert_status 200
      expect(item.reload).to have_attributes(
        status: 'rejected', reject_reason: 'duplicate', reject_note: 'Sent twice', raw_text: nil, ai_result: {}
      )
      expect(Idea.count).to eq 0
    end

    context 'without a reason' do
      let(:reject_reason) { nil }
      let(:reject_note) { nil }

      example_request 'Rejected', document: false do
        assert_status 200
        expect(item.reload).to have_attributes(status: 'rejected', reject_reason: nil, raw_text: nil)
      end
    end

    context 'without a known reason' do
      let(:reject_reason) { 'boring' }

      example_request 'Not rejected', document: false do
        assert_status 422
        expect(item.reload).to be_pending
        expect(item.raw_text).to be_present
      end
    end

    include_examples 'only for managers of the project, with AI analysis on'
  end
end
