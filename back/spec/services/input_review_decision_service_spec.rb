# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputReviewDecisionService do
  subject(:service) { described_class.new(item) }

  before { create(:idea_status_proposed) }

  let(:contributions) do
    [
      { 'title' => 'Shade on the playground', 'text' => 'Add <shade> sails.', 'author_label' => 'Anna' },
      { 'title' => 'Toilets', 'text' => 'Open the toilets.', 'author_label' => 'Mo' }
    ]
  end

  context 'in an ideation phase' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:phase) { project.phases.first }
    let(:item) { create(:input_review_item, phase:, channel: 'email', ai_result: { 'contributions' => contributions }) }

    it 'adds a published idea per chosen contribution, with the channel and no author' do
      ideas = service.approve!(contribution_indexes: [0], locale: 'en')

      expect(ideas.sole).to have_attributes(
        title_multiloc: { 'en' => 'Shade on the playground' },
        body_multiloc: { 'en' => '<p>Add &lt;shade&gt; sails.</p>' },
        channel: 'email',
        author_id: nil,
        publication_status: 'published',
        phase_ids: [phase.id]
      )
      expect(item.reload.input_ids).to eq [ideas.sole.id]
    end

    it 'ignores positions without a contribution' do
      expect { service.approve!(contribution_indexes: [5, -1]) }.to raise_error(ApiError, 'blank')
    end
  end

  context 'in a survey without an open question' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:phase) { project.phases.first }
    let(:item) { create(:input_review_item, phase:, kind: 'group_chat', ai_result: { 'contributions' => contributions }) }

    before do
      form = create(:custom_form, participation_context: phase)
      create(:custom_field_select, :with_options, resource: form, key: 'pet')
    end

    it 'cannot keep contributions' do
      expect { service.approve!(contribution_indexes: [0]) }.to raise_error(ApiError, 'no_open_question')
      expect(item.reload).to be_pending
    end
  end
end
