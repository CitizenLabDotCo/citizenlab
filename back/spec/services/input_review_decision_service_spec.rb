# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputReviewDecisionService do
  subject(:service) { described_class.new(item, manager) }

  before { create(:idea_status_proposed) }

  let(:manager) { create(:admin) }

  let(:contributions) do
    [
      { 'title' => 'Shade on the playground', 'text' => 'Add <shade> sails.', 'author_label' => 'Anna', 'spans' => [[0, 5]] },
      { 'title' => 'Toilets', 'text' => 'Open the toilets.', 'author_label' => 'Mo', 'spans' => [] }
    ]
  end

  context 'in an ideation phase' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:phase) { project.phases.first }
    let(:item) { create(:input_review_item, phase:, channel: 'email', ai_result: { 'contributions' => contributions }) }

    it 'adds a published, anonymous idea for a proposal, as the manager edited it, with the channel' do
      ideas = service.decide!([{ index: 0, decision: 'add', title: ' Shade sails ', text: 'Add <shade> sails, please.' }], locale: 'en')

      expect(ideas.sole).to have_attributes(
        title_multiloc: { 'en' => 'Shade sails' },
        body_multiloc: { 'en' => '<p>Add &lt;shade&gt; sails, please.</p>' },
        channel: 'email',
        author_id: nil,
        typed_in_by_id: manager.id,
        anonymous: true,
        publication_status: 'published',
        phase_ids: [phase.id]
      )
      expect(item.reload).to have_attributes(
        status: 'pending',
        input_ids: [ideas.sole.id],
        decisions: { '0' => { 'decision' => 'added', 'input_id' => ideas.sole.id } }
      )
      expect(item.raw_text).to be_present
    end

    it 'keeps the idea for screening when the phase screens every input' do
      allow(phase).to receive(:prescreening_all?).and_return(true)

      idea = service.decide!([{ index: 1, decision: 'add' }], locale: 'en').sole

      expect(idea.publication_status).to eq 'submitted'
    end

    it "starts from AI's proposal when the manager did not edit it" do
      idea = service.decide!([{ index: 1, decision: 'add' }], locale: 'en').sole

      expect(idea.title_multiloc).to eq('en' => 'Toilets')
    end

    it 'approves the item and wipes the message once every proposal is decided' do
      service.decide!([{ index: 0, decision: 'add' }])
      described_class.new(item.reload, manager).decide!([{ index: 1, decision: 'discard' }])

      expect(item.reload).to have_attributes(status: 'approved', raw_text: nil, ai_result: {}, reviewed_at: be_present)
      expect(item.decisions.transform_values { it['decision'] }).to eq('0' => 'added', '1' => 'discarded')
      expect(item.input_ids.size).to eq 1
    end

    it 'rejects the item, without a reason, when every proposal is discarded' do
      service.decide!([{ index: 0, decision: 'discard' }, { index: 1, decision: 'discard' }])

      expect(item.reload).to have_attributes(status: 'rejected', reject_reason: nil, raw_text: nil, input_ids: [])
    end

    it 'applies all decisions or none' do
      expect do
        service.decide!([{ index: 0, decision: 'add' }, { index: 1, decision: 'add', title: '' }])
      end.to raise_error(ApiError, 'blank')

      expect(item.reload).to have_attributes(status: 'pending', decisions: {}, input_ids: [])
      expect(Idea.count).to eq 0
    end

    it 'takes no decision twice, nor on a proposal that does not exist' do
      service.decide!([{ index: 0, decision: 'discard' }])

      expect { service.decide!([{ index: 0, decision: 'add' }]) }.to raise_error(ApiError, 'taken')
      expect { service.decide!([{ index: 2, decision: 'add' }]) }.to raise_error(ApiError, 'invalid')
      expect { service.decide!([{ index: 'x', decision: 'add' }]) }.to raise_error(ApiError, 'invalid')
      expect { service.decide!([{ index: 1, decision: 'maybe' }]) }.to raise_error(ApiError, 'inclusion')
      expect { service.decide!([]) }.to raise_error(ApiError, 'blank')
    end

    it 'can reject the whole item before a proposal is added' do
      service.decide!([{ index: 0, decision: 'discard' }])
      service.reject!

      expect(item.reload).to have_attributes(status: 'rejected', reject_reason: nil, raw_text: nil)
    end

    it 'cannot reject an item that already became an input' do
      service.decide!([{ index: 0, decision: 'add' }])

      expect { service.reject!(reason: 'spam') }.to raise_error(ApiError, 'has_inputs')
      expect(item.reload).to be_pending
    end
  end

  context 'in a survey' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:phase) { project.phases.first }
    let(:form) { create(:custom_form, participation_context: phase) }

    before { create(:custom_field_select, :with_options, resource: form, key: 'pet') }

    context 'with a message matched to the questions' do
      let(:item) { create(:input_review_item, phase:, ai_result: { 'answers' => { 'pet' => 'option1' } }) }

      it 'adds a response with the answers as the manager corrected them' do
        response = service.decide!([{ index: 0, decision: 'add', answers: { 'pet' => 'option2' } }]).sole

        expect(response).to have_attributes(channel: 'whatsapp', author_id: nil, anonymous: true, typed_in_by_id: manager.id)
        expect(item.reload).to have_attributes(status: 'approved', input_ids: [response.id], raw_text: nil)
      end
    end

    context 'without an open question' do
      let(:item) { create(:input_review_item, phase:, kind: 'group_chat', ai_result: { 'contributions' => contributions }) }

      it 'cannot add contributions' do
        expect { service.decide!([{ index: 0, decision: 'add' }]) }.to raise_error(ApiError, 'no_open_question')
        expect(item.reload).to be_pending
      end
    end
  end
end
