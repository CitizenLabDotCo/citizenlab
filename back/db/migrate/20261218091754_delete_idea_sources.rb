# frozen_string_literal: true

# The first sources did not record which page or action showed the popup or the block, so they
# cannot be mapped onto the current entry points. All of them are removed, so the figures start
# from one consistent set of values.
class DeleteIdeaSources < ActiveRecord::Migration[7.2]
  def up
    safety_assured { execute 'DELETE FROM idea_sources' }
  end

  def down
    # The deleted sources cannot be brought back.
  end
end
