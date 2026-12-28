# frozen_string_literal: true

# This initializer file is used to configure Sentry in our multitenancy
# context. Sentry is not unique to this engine, but just not configured in
# detail on the open-source version

# Loaded here, because Sentry already uses them while the app starts.
require 'multi_tenancy/sentry_event_filter'
require 'multi_tenancy/sentry_url_filter'

Sentry.init do |config|
  # We don't set the DSN here but pass it using the ENV variable SENTRY_DSN

  config.breadcrumbs_logger = %i[active_support_logger http_logger]

  # How many requests should be traced. For now, to limit performance impact,
  # start with 10%
  config.traces_sample_rate = 0.1

  # URLs of outgoing requests, error messages and job arguments can contain identifiers.
  config.before_breadcrumb = ->(breadcrumb, _hint) { MultiTenancy::SentryUrlFilter.filter_breadcrumb(breadcrumb) }
  config.before_send = ->(event, _hint) { MultiTenancy::SentryEventFilter.filter_event(event) }
  config.before_send_transaction = ->(event, _hint) { MultiTenancy::SentryUrlFilter.filter_transaction(event) }

  # We want to log every error in background jobs because the jobs are not transparent for
  # the user and it's harder to find bugs there.
  Que::Job # make sure it will raise error if we change background processing library
  config.excluded_exceptions = [] if $PROGRAM_NAME.include?('que')
end

Sentry.set_tags(cluster: CL2_CLUSTER)
