# frozen_string_literal: true

module Export
  module Pdf
    # Estimates how many pages the input responses PDF will have, so the admin
    # sees the size before starting the export, and so the export job knows
    # whether one Gotenberg render is enough or the PDF must be split into
    # parts.
    #
    # It renders SAMPLE_SIZE respondents spread over the whole set with the
    # same options as the real export, counts the pages and extrapolates. Answer lengths vary,
    # so this is an estimate, not an exact count. The cover page is not
    # counted.
    class InputResponsesEstimator
      SAMPLE_SIZE = 10

      # Above this, a single render risks Gotenberg's timeout, so the job
      # renders parts instead.
      SINGLE_PDF_MAX_PAGES = 1_000

      # Parts of a split export are smaller than a single PDF may be. The
      # progress bar only moves when a part is done, so smaller parts keep it
      # moving.
      PART_MAX_PAGES = 500

      # The default timeout suits a web request. The export job passes the
      # long one: there the sample waits behind other tenants' renders on the
      # shared Gotenberg, and failing it would fail the whole export.
      def initialize(phase, redacted_field_keys: [], hide_unanswered: true, timeout: GotenbergClient::DEFAULT_TIMEOUT_SECONDS)
        @phase = phase
        @redacted_field_keys = redacted_field_keys
        @hide_unanswered = hide_unanswered
        @timeout = timeout
      end

      def responses
        @responses ||= InputResponsesGenerator.ordered_inputs(@phase).count
      end

      def pages
        return 0 if responses.zero?

        @pages ||= begin
          sample_size = [responses, SAMPLE_SIZE].min
          (sample_pages * responses / sample_size.to_f).ceil
        end
      end

      # Up to SAMPLE_SIZE responses, the sample would be the whole export, so
      # skip that extra render: so few respondents never reach the limit.
      def split?
        responses > SAMPLE_SIZE && pages > SINGLE_PDF_MAX_PAGES
      end

      # How many respondents fit in one part of at most PART_MAX_PAGES pages.
      def respondents_per_part
        return responses if pages.zero?

        [(PART_MAX_PAGES * responses / pages.to_f).floor, 1].max
      end

      private

      def sample_pages
        pdf = InputResponsesGenerator.new(
          @phase,
          cover: { include: false },
          redacted_field_keys: @redacted_field_keys,
          hide_unanswered: @hide_unanswered,
          inputs: InputResponsesGenerator.ordered_inputs(@phase).where(id: sample_ids),
          show_footer: false
        ).generate_pdf(timeout: @timeout)

        PDF::Reader.new(pdf).page_count
      ensure
        pdf&.close!
      end

      # Every Nth respondent rather than the first ones: the first are often
      # admin test submissions or short early answers, which would make long
      # surveys look short.
      def sample_ids
        ids = InputResponsesGenerator.ordered_inputs(@phase).pluck(:id)
        return ids if ids.size <= SAMPLE_SIZE

        step = ids.size / SAMPLE_SIZE.to_f
        Array.new(SAMPLE_SIZE) { |i| ids[(i * step).floor] }
      end
    end
  end
end
