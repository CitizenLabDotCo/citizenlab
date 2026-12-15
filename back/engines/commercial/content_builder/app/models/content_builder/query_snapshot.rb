# frozen_string_literal: true

# == Schema Information
#
# Table name: content_builder_query_snapshots
#
#  id          :uuid             not null, primary key
#  layout_id   :uuid             not null
#  query_hash  :string           not null
#  sql         :text             not null
#  data        :jsonb            not null
#  executed_at :datetime         not null
#  created_at  :datetime         not null
#  updated_at  :datetime         not null
#
# Indexes
#
#  index_query_snapshots_on_layout_id_and_query_hash  (layout_id,query_hash) UNIQUE
#
# Foreign Keys
#
#  fk_rails_...  (layout_id => content_builder_layouts.id) ON DELETE => cascade
#
module ContentBuilder
  # One reporting query and the answer it gave, stored against the layout that asks it.
  #
  # A report is a picture of a moment. Every query a block runs is executed once, when
  # the block is first rendered, and every later read — by the admin editing, by a
  # reader, by the PDF export — returns this stored answer. Three things follow that
  # the live path cannot give: a reader never executes SQL, the report does not change
  # under the admin while they edit it, and a check of a block is repeatable.
  #
  # "Refresh data" is the explicit admin action that replaces these.
  class QuerySnapshot < ApplicationRecord
    belongs_to :layout, class_name: 'ContentBuilder::Layout'

    # Uniqueness is the index's job alone: a model validation would turn the race two
    # blocks asking the same question can lose into RecordInvalid, which
    # create_or_find_by! does not recover from.
    validates :query_hash, presence: true
    validates :sql, presence: true
    validates :executed_at, presence: true

    # The identity of a question, independent of how it was spelled: the SQL sandbox's
    # normalized SQL is what gets hashed, so whitespace cannot fork a snapshot.
    def self.hash_for(normalized_sql)
      Digest::SHA256.hexdigest(normalized_sql)
    end

    # True when a query failed because of what it names: a column or a view that is
    # gone (SQLSTATE class 42). False for a timeout, a lost connection or a missing
    # grant, which rewriting the query would not fix.
    # @param error [ActiveRecord::StatementInvalid]
    def self.outdated?(error)
      cause = error.cause
      cause.is_a?(PG::SyntaxErrorOrAccessRuleViolation) && !cause.is_a?(PG::InsufficientPrivilege)
    end

    # @param result [McpServer::ReportingQueryRunner::Result]
    # @return [Hash] the +data+ column for that result.
    def self.data_for(result)
      { 'columns' => result.columns, 'rows' => result.rows, 'truncated' => result.truncated }
    end

    # Stores an answer for a layout. Two askers of the same question can race: the
    # unique index decides, and the loser gets what the winner stored.
    # @param data [Hash] see {.data_for}.
    def self.keep(layout_id:, sql:, data:)
      create_or_find_by!(layout_id: layout_id, query_hash: hash_for(sql)) do |snapshot|
        snapshot.assign_attributes(sql: sql, data: data, executed_at: Time.current)
      end
    end

    # The layout's stored answer to a query, running the query only if there is none.
    # @yieldreturn [McpServer::ReportingQueryRunner::Result] the query's result.
    def self.fetch(layout_id:, sql:)
      find_by(layout_id: layout_id, query_hash: hash_for(sql)) ||
        keep(layout_id: layout_id, sql: sql, data: data_for(yield))
    end

    def columns = data['columns'] || []
    def rows = data['rows'] || []
    def truncated? = data['truncated'].present?
  end
end
