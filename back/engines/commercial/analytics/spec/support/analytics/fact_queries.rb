# frozen_string_literal: true

module Analytics
  module FactQueriesSpecSupport
    # Runs a query through the engine, the way the report builder's named queries do.
    def run_fact_query(query, exclude_admins_and_moderators: false)
      results, errors, _paginations = Analytics::MultipleQueries
        .new(exclude_admins_and_moderators: exclude_admins_and_moderators)
        .run(query)
      expect(errors).to be_empty
      results
    end
  end
end

RSpec.configure do |config|
  config.include Analytics::FactQueriesSpecSupport
end
