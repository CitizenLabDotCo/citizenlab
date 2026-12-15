# frozen_string_literal: true

require 'rails_helper'

describe Analysis::Facets::AuthorCustomFieldAnswer do
  subject(:facet) { described_class.new(gender) }

  let(:gender) { create(:custom_field_gender, :with_options) }

  it 'counts under author_custom_field_answers' do
    expect(facet.key).to eq 'author_custom_field_answers'
  end

  it 'counts the given ideas, not their authors, per answer of their author' do
    woman = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: gender, value: 'female')])
    ideas = [
      create(:idea, author: woman),
      create(:idea, author: woman),
      create(:idea, author: create(:user)),
      create(:idea, author: woman, anonymous: true)
    ]
    _not_given = create(:idea, author: woman)

    counts = facet.counts(Idea.where(id: ideas))

    expect(counts).to eq({ gender.id => { 'male' => 0, 'female' => 2, 'unspecified' => 0, '_blank' => 1 } })
  end
end
