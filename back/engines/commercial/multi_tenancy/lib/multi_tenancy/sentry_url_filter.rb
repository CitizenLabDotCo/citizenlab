# frozen_string_literal: true

module MultiTenancy
  # Sentry stores the URL of every outgoing HTTP request, in breadcrumbs and in traces.
  # Some APIs take an identifier in the path of the URL. Hides such numbers.
  module SentryUrlFilter
    FILTERED = '[Filtered]'
    # A path segment or parameter of 8 or more digits, also with separators.
    LONG_NUMBER = /(?<![\w-])\d[\d.-]{6,}\d(?![\w-])/

    class << self
      def filter_breadcrumb(breadcrumb)
        breadcrumb.data = filter_values(breadcrumb.data) if breadcrumb.data.is_a?(Hash)
        breadcrumb
      end

      def filter_transaction(event)
        event.spans&.each do |span|
          span[:description] = filter(span[:description])
          span[:data] = filter_values(span[:data]) if span[:data].is_a?(Hash)
        end
        event
      end

      def filter(value)
        value.is_a?(String) && value.include?('://') ? value.gsub(LONG_NUMBER, FILTERED) : value
      end

      private

      def filter_values(data)
        data.transform_values { |value| filter(value) }
      end
    end
  end
end
