# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::Base do
  subject(:query) { query_class.new(build(:user)) }

  let(:query_class) { Class.new(described_class) }

  describe '#without_admins_and_moderators' do
    let(:sessions) { Analytics::FactSession.all }

    before do
      create(:session)
      create(:session, user_id: create(:user).id)
      create(:session, user_id: create(:admin).id)
      create(:session, user_id: create(:project_moderator).id)
    end

    it 'keeps every row when not asked to leave them out' do
      expect(query.send(:without_admins_and_moderators, sessions, false).count).to eq(4)
    end

    it 'leaves out admins and moderators, and keeps rows without a user' do
      expect(query.send(:without_admins_and_moderators, sessions, true).count).to eq(2)
    end
  end

  describe '#with_dimensions' do
    it 'leaves out rows whose dimension has no match' do
      create(:dimension_date, date: Date.new(2022, 9, 1))
      create(:session, created_at: Date.new(2022, 9, 1).to_time(:utc))
      create(:session, created_at: Date.new(2022, 9, 2).to_time(:utc))

      sessions = query.send(:with_dimensions, Analytics::FactSession.all, :dimension_date_created)

      expect(sessions.count).to eq(1)
    end

    it 'reads the key of a dimension whose association does not name it' do
      create(:project)

      statuses = query.send(:with_dimensions, Analytics::FactProjectStatus.all, :dimension_date)

      expect { statuses.count }.not_to raise_error
    end
  end

  describe '#date_condition' do
    it 'is empty when both dates are blank, whatever their type' do
      ['', nil, [], {}, false].each do |blank|
        expect(query.send(:date_condition, :dimension_date_created, blank, blank)).to eq({})
      end
    end

    it 'raises for a date that cannot be parsed, including one too long to parse' do
      ['garbage', 'x' * 200].each do |date|
        expect { query.send(:date_condition, :dimension_date_created, date, nil) }
          .to raise_error(RuntimeError, /Invalid date/)
      end
    end
  end

  describe '#project_condition' do
    before do
      create(:delivery)
      create(:delivery, campaign: create(:manual_project_participants_campaign, context: create(:project)))
    end

    def count_for(project_id)
      Analytics::FactEmailDelivery.where(query.send(:project_condition, :dimension_project_id, project_id)).count
    end

    it 'matches rows without a project for an empty string in a list' do
      expect(count_for([''])).to eq(1)
    end

    it 'does not treat a whitespace id in a list as blank' do
      expect(count_for([' '])).to eq(0)
    end

    it 'raises for a hash or a nested list' do
      [{ 'id' => 'x' }, [{ 'id' => 'x' }], [['x']]].each do |project_id|
        expect { count_for(project_id) }.to raise_error(RuntimeError, /Invalid project id/)
      end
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

    it 'keeps a single column whose value is an array whole' do
      rows = query.send(:pluck_rows, sessions, 'session_ids' => 'array_agg(id)')

      expect(rows.sole['session_ids']).to match_array(Analytics::FactSession.pluck(:id))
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
