# frozen_string_literal: true

require 'rails_helper'

# The platform cache key is the same in every example, so each one starts from an empty
# cache.
describe ReportBuilder::Queries::LiveFigures, :clear_cache do
  subject(:query) { described_class.new(nil) }

  before_all { Analytics::PopulateDimensionsService.populate_types }

  let!(:listed) { create(:project) }
  let!(:unlisted) { create(:project, listed: false) }

  before do
    create(:idea, project: listed)
    create_list(:idea, 2, project: unlisted)
  end

  describe '#run_query' do
    it 'returns every figure' do
      expect(query.run_query(scope_type: 'platform').keys).to match_array(described_class::FIGURES.keys)
    end

    it 'counts the listed projects by default, and the link-only ones too when asked' do
      expect(query.run_query(scope_type: 'platform')[:ideas]).to eq 1
      expect(query.run_query(scope_type: 'platform', include_unlisted: 'true')[:ideas]).to eq 3
      expect(query.run_query(scope_type: 'platform', include_unlisted: true)[:ideas]).to eq 3
    end

    it 'counts the listed projects when include_unlisted is "false"' do
      expect(query.run_query(scope_type: 'platform', include_unlisted: 'false')[:ideas]).to eq 1
    end

    it 'gives every caller the same answer' do
      admin_figures = described_class.new(create(:admin)).run_query(scope_type: 'platform', exclude_admins_and_moderators: true)
      Rails.cache.clear

      expect(query.run_query(scope_type: 'platform', exclude_admins_and_moderators: false)).to eq admin_figures
    end

    it 'raises on an unknown or missing scope_type' do
      expect { query.run_query(scope_type: 'galaxy') }.to raise_error(ArgumentError)
      expect { query.run_query }.to raise_error(ArgumentError)
    end

    it 'answers from the cache for a day' do
      query.run_query(scope_type: 'platform')
      create(:idea, project: listed)

      expect(query.run_query(scope_type: 'platform')[:ideas]).to eq 1
      travel(1.day + 1.minute) { expect(query.run_query(scope_type: 'platform')[:ideas]).to eq 2 }
    end

    it 'does not query again once cached' do
      query.run_query(scope_type: 'platform')
      expect(ReportBuilder::LiveFigures::ProjectSet).not_to receive(:for_platform)

      query.run_query(scope_type: 'platform')
    end
  end
end
