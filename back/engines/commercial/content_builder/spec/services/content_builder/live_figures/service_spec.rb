# frozen_string_literal: true

require 'rails_helper'

# The platform cache key is the same in every example, so each one starts from an empty
# cache.
describe ContentBuilder::LiveFigures::Service, :clear_cache do
  before_all { Analytics::PopulateDimensionsService.populate_types }

  let!(:listed) { create(:project) }
  let!(:unlisted) { create(:project, listed: false) }

  before do
    create(:idea, project: listed)
    create_list(:idea, 2, project: unlisted)
  end

  describe '#platform' do
    it 'returns every figure' do
      expect(described_class.new.platform.keys).to match_array(described_class::FIGURES.keys)
    end

    it 'counts the listed projects by default, and the link-only ones too when asked' do
      expect(described_class.new.platform[:ideas]).to eq 1
      expect(described_class.new(include_unlisted: true).platform[:ideas]).to eq 3
    end

    it 'answers from the cache for a day' do
      described_class.new.platform
      create(:idea, project: listed)

      expect(described_class.new.platform[:ideas]).to eq 1
      travel(1.day + 1.minute) { expect(described_class.new.platform[:ideas]).to eq 2 }
    end

    it 'does not query again once cached' do
      described_class.new.platform
      expect(ContentBuilder::LiveFigures::ProjectSet).not_to receive(:for_platform)

      described_class.new.platform
    end
  end
end
