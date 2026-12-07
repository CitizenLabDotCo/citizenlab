# frozen_string_literal: true

# This migration comes from analytics (originally 20261207180000)
# The unique index on (name, parent) treats NULL parents as distinct, so the types without a
# parent could be stored many times over (TAN-9259). This removes the copies still stored, then
# makes the index refuse new ones.
class MakeDimensionTypesUniqueWithNullParents < ActiveRecord::Migration[7.2]
  def up
    # PARTITION BY puts NULL parents in one group, which a join on `parent = parent` would not.
    # Keeps the lowest id of each type, as single_use:remove_duplicate_dimension_types did.
    deleted = exec_delete(<<~SQL.squish)
      DELETE FROM analytics_dimension_types
      WHERE id IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (PARTITION BY name, parent ORDER BY id) AS n
          FROM analytics_dimension_types
        ) numbered
        WHERE n > 1
      )
    SQL
    say "Deleted #{deleted} duplicate dimension types in #{connection.current_schema}" if deleted.positive?

    remove_index :analytics_dimension_types, %i[name parent]
    add_index :analytics_dimension_types, %i[name parent], unique: true, nulls_not_distinct: true
  end

  def down
    remove_index :analytics_dimension_types, %i[name parent]
    add_index :analytics_dimension_types, %i[name parent], unique: true
  end
end
