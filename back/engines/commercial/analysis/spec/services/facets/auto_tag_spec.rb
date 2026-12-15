# frozen_string_literal: true

require 'rails_helper'

describe Analysis::Facets::AutoTag do
  subject(:facet) { described_class.new }

  it 'counts under auto_tag_id' do
    expect(facet.key).to eq 'auto_tag_id'
  end

  it 'counts the given ideas per tag' do
    tag, other_tag = create_list(:tag, 2)
    idea1, idea2, idea3 = create_list(:idea, 3)
    create(:tagging, tag:, input: idea1)
    create(:tagging, tag:, input: idea2)
    create(:tagging, tag: other_tag, input: idea2)
    create(:tagging, tag: other_tag, input: idea3)

    expect(facet.counts(Idea.where(id: [idea1, idea2]))).to eq({ tag.id => 2, other_tag.id => 1 })
  end
end
