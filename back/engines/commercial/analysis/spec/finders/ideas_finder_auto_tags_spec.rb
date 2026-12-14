# frozen_string_literal: true

require 'rails_helper'

describe IdeasFinder do
  describe '#auto_tags_condition' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:tag) { create(:tag) }
    let(:other_tag) { create(:tag) }
    let!(:tagged) { create(:idea, project:) }
    let!(:other_tagged) { create(:idea, project:) }
    let!(:without_tag) { create(:idea, project:) }
    let(:params) { { auto_tags: [tag.id] } }

    before do
      create(:tagging, tag:, input: tagged)
      create(:tagging, tag: other_tag, input: other_tagged)
    end

    def find_ids(user)
      described_class.new(params, current_user: user).find_records.pluck(:id)
    end

    it 'lists the inputs with one of the tags for a moderator of the project' do
      expect(find_ids(create(:project_moderator, projects: [project]))).to eq [tagged.id]

      params[:auto_tags] = [tag.id, other_tag.id]
      expect(find_ids(create(:admin))).to contain_exactly(tagged.id, other_tagged.id)
    end

    it 'lists no inputs for anyone else' do
      expect(find_ids(create(:project_moderator))).to eq []
      expect(find_ids(create(:user))).to eq []
      expect(find_ids(nil)).to eq []
    end

    it 'does not filter without tags' do
      params[:auto_tags] = []
      expect(find_ids(create(:user))).to contain_exactly(tagged.id, other_tagged.id, without_tag.id)
    end
  end
end
