module Files
  class GeneratePreviewJob < ::ApplicationJob
    queue_as :default

    # The preview was deleted while the job was queued: there is nothing to generate.
    # Other errors while loading it (e.g. a dropped DB connection) are re-raised so the
    # job is retried and reported.
    rescue_from(ActiveJob::DeserializationError) do |exception|
      raise unless exception.cause.is_a?(ActiveRecord::RecordNotFound)

      Rails.logger.warn("#{self.class.name}: record no longer exists, skipping.")
    end

    def run(preview)
      PreviewService.new.generate_preview_content(preview)
    rescue StandardError
      if error_count >= (maximum_retry_count - 1)
        preview.update!(status: 'failed')
      end
      raise
    end
  end
end
