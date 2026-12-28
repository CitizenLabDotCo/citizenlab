# frozen_string_literal: true

require 'long_number_filter'

module MultiTenancy
  # Limits what an error event contains before it is sent to Sentry.
  module SentryEventFilter
    class << self
      def filter_event(event)
        filter_messages(event)
        filter_job_arguments(event)
        event
      end

      private

      # Error messages can repeat the input, or the response of an external service.
      def filter_messages(event)
        event.message = LongNumberFilter.filter(event.message)
        return unless event.is_a?(Sentry::ErrorEvent) && event.exception

        exceptions = event.exception.values # not a hash
        exceptions.each { |exception| exception.value = LongNumberFilter.filter(exception.value) }
      end

      # Sentry adds the arguments of a failed job, also when the job does not log them.
      def filter_job_arguments(event)
        return unless event.extra.is_a?(Hash) && event.extra.key?(:arguments)

        job_class = event.extra[:active_job].to_s.safe_constantize
        return unless job_class.respond_to?(:log_arguments?) && !job_class.log_arguments?

        event.extra = event.extra.merge(arguments: LongNumberFilter::FILTERED)
      end
    end
  end
end
