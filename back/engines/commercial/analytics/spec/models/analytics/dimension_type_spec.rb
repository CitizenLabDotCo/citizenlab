# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::DimensionType do
  subject { build(:dimension_type) }

  describe 'validations' do
    it { is_expected.to be_valid }
    it { is_expected.to validate_presence_of(:name) }
  end

  describe 'unique index on name and parent' do
    before { described_class.create!(name: 'basket', parent: nil) }

    it 'refuses a second copy of a type without a parent' do
      expect { described_class.create!(name: 'basket', parent: nil) }
        .to raise_error(ActiveRecord::RecordNotUnique)
    end

    # Two runs of PopulateDimensionsService at once can both find a type missing.
    it 'makes insert_all skip a type without a parent that is already stored' do
      expect { described_class.insert_all([{ name: 'basket', parent: nil }]) }
        .not_to change(described_class, :count)
    end
  end
end
