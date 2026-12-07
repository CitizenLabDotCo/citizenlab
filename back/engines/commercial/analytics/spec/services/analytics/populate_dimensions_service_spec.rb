# frozen_string_literal: true

require 'rails_helper'

describe Analytics::PopulateDimensionsService do
  describe 'run with no ideas' do
    before_all do
      described_class.run
    end

    it 'has a last dimension date six months in the future' do
      expect(Analytics::DimensionDate.last.date).to eq(Time.zone.today + 180.days)
    end

    it 'has a first dimension date the same as the app configuration date' do
      expect(Analytics::DimensionDate.first.date).to eq(AppConfiguration.instance.created_at.to_date)
    end

    it 'has at least 180 date dimensions (minimum dates in 6 months)' do
      expect(Analytics::DimensionDate.count).to be >= 180
    end

    it 'has every listed dimension type once' do
      expect(Analytics::DimensionType.count).to eq(described_class.types.size)
    end

    it 'does not add any extra types if it is run again' do
      expect { described_class.run }.not_to change(Analytics::DimensionType, :count)
    end

    it 'backfills date dimensions if an idea has a created date before the app configuration created date' do
      idea_date = AppConfiguration.instance.created_at - 5.days
      create(:idea, created_at: idea_date)
      expect { described_class.run }.to change(Analytics::DimensionDate, :count).by(5)
      expect(Analytics::DimensionDate.order(:date).first.date).to eq(idea_date.to_date)
    end

    it 'maintains a full six months of dates in the future if it is run the next day' do
      travel 1.day
      expect { described_class.run }.to change(Analytics::DimensionDate, :count).by(1)
    end

    it 'creates new dates in the future and past - moving forward & adding an earlier input', :aggregate_failures do
      travel 5.days
      input_date = Analytics::DimensionDate.order(:date).first.date - 5.days
      create(:idea, created_at: input_date)
      expect { described_class.run }.to change(Analytics::DimensionDate, :count).by(10)
    end
  end

  describe '.populate_types' do
    before { described_class.populate_types }

    it 'does not copy the types without a parent when a stored type is no longer in the list' do
      Analytics::DimensionType.create!(name: 'follower', parent: 'topic')

      expect { 2.times { described_class.populate_types } }.not_to change(Analytics::DimensionType, :count)
    end

    it 'adds only the types that are missing' do
      Analytics::DimensionType.where(name: 'basket').delete_all

      expect { described_class.populate_types }.to change(Analytics::DimensionType, :count).by(1)
      expect(Analytics::DimensionType.where(name: 'basket', parent: nil).count).to eq 1
    end

    it 'cannot store a second copy of a type without a parent' do
      expect { Analytics::DimensionType.create!(name: 'basket', parent: nil) }
        .to raise_error(ActiveRecord::RecordNotUnique)
    end

    # Two runs at once can both find a type missing; the second insert must be a no-op.
    it 'skips a type without a parent that is already stored when inserting it' do
      expect { Analytics::DimensionType.insert_all([{ name: 'basket', parent: nil }]) }
        .not_to change(Analytics::DimensionType, :count)
    end
  end
end
