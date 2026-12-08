# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::Base do
  subject(:query) { query_class.new(build(:user)) }

  let(:query_class) do
    Class.new(described_class) do
      protected

      def query(**_props)
        { fact: 'session', aggregations: { all: 'count' } }
      end
    end
  end

  describe '#run_query' do
    before do
      create(:session)
      create(:session, user_id: create(:user).id)
      create(:session, user_id: create(:admin).id)
    end

    it 'includes admins and moderators by default' do
      expect(query.run_query).to eq([{ 'count' => 3 }])
    end

    it 'leaves out admins and moderators when asked, without a role filter in the query' do
      expect(query.run_query(exclude_admins_and_moderators: true)).to eq([{ 'count' => 2 }])
    end
  end
end
