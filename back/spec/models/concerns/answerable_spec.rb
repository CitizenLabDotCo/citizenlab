# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Answerable do
  describe '#answer_for_key' do
    let_it_be(:user) { create(:user) }

    before_all do
      pet_field = create(:custom_field, key: 'pet')
      create(:custom_field_answer, answerable: user, custom_field: pet_field, value: 'other')
      create(:custom_field_answer, answerable: user, key: 'pet_other', custom_field: pet_field, value: 'A ferret')
    end

    it 'returns the answer stored under the key' do
      expect(user.answer_for_key('pet').value).to eq 'other'
      expect(user.answer_for_key('pet_other').value).to eq 'A ferret'
    end

    it 'returns nil when there is no answer under the key' do
      expect(user.answer_for_key('unanswered')).to be_nil
    end

    it 'does not query when the answers are preloaded' do
      preloaded = User.includes(:custom_field_answers).find(user.id)

      expect { preloaded.answer_for_key('pet') }.not_to exceed_query_limit(0)
    end
  end

  describe '#answer_values_by_key' do
    let(:user) { create(:user) }

    it 'returns the value of every answer by key' do
      pet_field = create(:custom_field, key: 'pet')
      create(:custom_field_answer, answerable: user, custom_field: pet_field, value: 'other')
      create(:custom_field_answer, answerable: user, key: 'pet_other', custom_field: pet_field, value: 'A ferret')

      expect(user.reload.answer_values_by_key).to eq('pet' => 'other', 'pet_other' => 'A ferret')
    end

    it 'leaves out answers marked for destruction, like answer_for_key' do
      create(:custom_field_answer, answerable: user, custom_field: create(:custom_field, key: 'pet'), value: 'other')
      user.reload.custom_field_answers.to_a.first.mark_for_destruction

      expect(user.answer_values_by_key).to eq({})
    end
  end
end
