# frozen_string_literal: true

module ContentBuilder
  module CustomBlocks
    # Starts a renderer task when the renderer's ECS service runs none, and waits until
    # it answers. Outside office hours the service is scaled to zero, and without a
    # renderer a report comes out without charts.
    #
    # Does nothing without CUSTOM_BLOCK_RENDERER_ECS_SERVICE_ARN, as in development,
    # where the renderer is a compose service that is always up.
    class RendererStarter
      # A task pulls the renderer image and starts Chromium before it answers.
      WAIT_SECONDS = 5 * 60
      POLL_SECONDS = 5

      def initialize(
        client: RendererClient.new,
        service_arn: ENV.fetch('CUSTOM_BLOCK_RENDERER_ECS_SERVICE_ARN', nil),
        ecs: nil
      )
        @client = client
        @service_arn = service_arn
        @ecs = ecs
      end

      # @return [Boolean] false when a task was needed and did not come up in time.
      def call
        return true if @service_arn.blank? || @client.up?

        wait_until_up
      rescue Aws::Errors::ServiceError, Aws::Errors::MissingCredentialsError, Aws::Errors::InvalidARNError => e
        ErrorReporter.report(e)
        false
      end

      private

      def start_task
        service = ecs.describe_services(cluster: cluster, services: [@service_arn]).services.first
        # Only from zero: a higher count was set by autoscaling, and lowering it would
        # stop tasks that are in use.
        return if service.nil? || service.desired_count.positive?

        ecs.update_service(cluster: cluster, service: @service_arn, desired_count: 1)
      end

      # Starts the task again whenever the count is back at zero: the idle alarm keeps
      # setting it to the minimum for a minute or two after the last task stopped.
      def wait_until_up
        deadline = monotonic_now + WAIT_SECONDS
        loop do
          start_task
          sleep POLL_SECONDS
          return true if @client.up?
          return false if monotonic_now >= deadline
        end
      end

      def ecs
        @ecs ||= Aws::ECS::Client.new(region: arn.region)
      end

      # arn:aws:ecs:<region>:<account>:service/<cluster>/<service>
      def cluster
        arn.resource.split('/')[1]
      end

      def arn
        @arn ||= Aws::ARNParser.parse(@service_arn)
      end

      def monotonic_now
        Process.clock_gettime(Process::CLOCK_MONOTONIC)
      end
    end
  end
end
