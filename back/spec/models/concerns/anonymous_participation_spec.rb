# frozen_string_literal: true

require 'rails_helper'

describe AnonymousParticipation do
  describe '#public_author_hash' do
    let(:author) { create(:user) }
    let(:project) { create(:single_phase_ideation_project) }

    def anonymous_idea(attributes = {})
      create(:idea, author: author, project: project, anonymous: true, **attributes)
    end

    it 'differs from the stored author hash' do
      idea = anonymous_idea

      expect(idea.author_hash).to be_present
      expect(idea.public_author_hash).to match(/\A\h{64}\z/)
      expect(idea.public_author_hash).not_to include(idea.author_hash.first(8))
    end

    it 'is the same for all anonymous contributions of an author in a project' do
      idea = anonymous_idea

      expect(anonymous_idea.public_author_hash).to eq idea.public_author_hash
      expect(anonymous_idea(author: create(:user)).public_author_hash).not_to eq idea.public_author_hash
      expect(create(:idea, author: author, project: project).public_author_hash).not_to eq idea.public_author_hash
    end

    it 'is nil without an author hash' do
      expect(build(:comment, author: nil, author_hash: nil).public_author_hash).to be_nil
    end
  end
end
