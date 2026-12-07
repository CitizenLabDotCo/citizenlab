# frozen_string_literal: true

module ReportBuilder
  # Reading a query that is open to visitors. The record is the query's resolved name and
  # its props. Platform figures count only what any visitor may see, so anyone may read
  # them; any other scope is refused until it has its own check.
  class PublicGraphDataUnitPolicy < ::ApplicationPolicy
    def public?
      Analytics::QueryRepository::PUBLIC_RESOLVED_NAMES.include?(record[:resolved_name]) &&
        record.dig(:props, :scope_type) == 'platform'
    end
  end
end
