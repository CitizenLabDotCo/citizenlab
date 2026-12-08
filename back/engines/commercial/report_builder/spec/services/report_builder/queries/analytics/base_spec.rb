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

  describe '#pluck_rows' do
    let(:sessions) { Analytics::FactSession.all }

    before do
      create(:dimension_date, date: Date.new(2022, 9, 1))
      create_list(:session, 3, created_at: Date.new(2022, 9, 1).to_time(:utc))
    end

    it 'returns one hash per row, keyed by the given names' do
      rows = query.send(
        :pluck_rows,
        query.send(:with_dimensions, sessions.group('dimension_date_created.month'), :dimension_date_created),
        'count' => 'COUNT(*)',
        'dimension_date_created.month' => nil
      )

      expect(rows).to eq([{ 'count' => 3, 'dimension_date_created.month' => '2022-09' }])
    end

    it 'returns a hash for a single column too' do
      expect(query.send(:pluck_rows, sessions, 'count' => 'COUNT(*)')).to eq([{ 'count' => 3 }])
    end

    it 'returns at most MAX_ROWS rows' do
      stub_const("#{described_class}::MAX_ROWS", 2)

      expect(query.send(:pluck_rows, sessions, 'session_id' => 'id').size).to eq(2)
    end

    it 'runs a single query' do
      queries = []
      callback = ->(*, payload) { queries << payload[:sql] unless payload[:name] == 'SCHEMA' }

      ActiveSupport::Notifications.subscribed(callback, 'sql.active_record') do
        query.send(:pluck_rows, sessions, 'count' => 'COUNT(*)')
      end

      expect(queries.size).to eq(1)
    end
  end
end
