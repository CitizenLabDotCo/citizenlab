# frozen_string_literal: true

module Analytics
  class MultipleQueries
    def initialize(exclude_admins_and_moderators: false)
      @exclude_admins_and_moderators = exclude_admins_and_moderators
    end

    def run(json_query_input)
      json_queries = Array.wrap(json_query_input)

      results = []
      errors = {}
      queries = []
      paginations = []

      json_queries.each_with_index do |json_query, index|
        query = Query.new(json_query, exclude_admins_and_moderators: @exclude_admins_and_moderators)
        queries.push(query)
        query.validate
        next if query.valid

        errors[index] = query.error_messages
      end

      if errors.blank?
        queries.each_with_index do |query, index|
          query.run
          if query.failed
            errors[index] = query.error_messages
          else
            paginations.push(query.pagination)
            results.push(query.results)
          end
        end
      end

      unless json_query_input.instance_of?(Array)
        results = results.first unless results.empty?
        paginations = paginations.first unless paginations.empty?
        errors = errors[0] if errors.key?(0)
      end

      [results, errors, paginations]
    end
  end
end
