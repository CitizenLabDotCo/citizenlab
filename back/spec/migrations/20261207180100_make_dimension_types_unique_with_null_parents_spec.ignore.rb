# frozen_string_literal: true

# Named `*_spec.ignore.rb`, like the other specs in this directory, so the default run skips it.
# Run it explicitly with:
#
#   bundle exec rspec spec/migrations/20261207180100_make_dimension_types_unique_with_null_parents_spec.ignore.rb

require 'rails_helper'
require Rails.root.join('db/migrate/20261207180100_make_dimension_types_unique_with_null_parents.analytics')

RSpec.describe MakeDimensionTypesUniqueWithNullParents do
  subject(:migration) { described_class.new }

  let(:connection) { ActiveRecord::Base.connection }

  # Each example runs in a transaction, so the index swap is rolled back after it.
  before do
    ActiveRecord::Migration.suppress_messages { migration.migrate(:down) }
    Analytics::PopulateDimensionsService.populate_types
  end

  def insert_copies(name, count)
    count.times do
      connection.execute("INSERT INTO analytics_dimension_types (name) VALUES (#{connection.quote(name)})")
    end
  end

  def count(name, parent)
    Analytics::DimensionType.where(name: name, parent: parent).count
  end

  it 'keeps one row of each type without a parent, and leaves the other types alone' do
    insert_copies('basket', 3)
    insert_copies('poll', 2)
    kept = Analytics::DimensionType.where(name: 'basket').order(:id).first

    ActiveRecord::Migration.suppress_messages { migration.migrate(:up) }

    expect(count('basket', nil)).to eq 1
    expect(count('poll', nil)).to eq 1
    expect(Analytics::DimensionType.find_by(name: 'basket')).to eq kept
    expect(Analytics::DimensionType.count).to eq Analytics::PopulateDimensionsService.types.size
  end

  it 'deletes nothing where there are no copies' do
    expect { ActiveRecord::Migration.suppress_messages { migration.migrate(:up) } }
      .not_to change(Analytics::DimensionType, :count)
  end

  it 'makes the index refuse a copy of a type without a parent' do
    ActiveRecord::Migration.suppress_messages { migration.migrate(:up) }

    expect { insert_copies('basket', 1) }.to raise_error(ActiveRecord::RecordNotUnique)
  end
end
