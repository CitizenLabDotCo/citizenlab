# frozen_string_literal: true

module Export
  module Pdf
    # Renders the input responses PDF of a phase in the background (the
    # Gotenberg render takes minutes for large phases) and stores the result as
    # a transient +Export::ResultFile+ for the requesting admin to download.
    #
    # Up to InputResponsesEstimator::SINGLE_PDF_MAX_PAGES the result is one
    # PDF from one Gotenberg render. Above that, one render cannot finish in
    # time, so the job renders parts of whole respondents, about
    # InputResponsesEstimator::PART_MAX_PAGES estimated pages each, one
    # Gotenberg call per part, and stores them as a ZIP. The parts are not
    # merged into one PDF because merging drops the PDF tags that make it
    # accessible.
    #
    # Progress is reported through the +Jobs::Tracker+ of the job: one unit per
    # input, plus one unit per Gotenberg render so the bar does not sit at 100%
    # while Chromium works.
    #
    # Always enqueue via +with_tracking+: the result is only reachable through
    # the tracker, so an untracked run fails when storing it.
    class InputResponsesJob < ApplicationJob
      include Jobs::TrackableJob

      # A retry renders the whole export again, on the Gotenberg service that
      # all tenants share. So allow a single retry, for transient Gotenberg
      # hiccups, instead of the default 9.
      MAX_RETRY_COUNT = 1

      def perform(phase, cover:, redacted_field_keys:, locale:, hide_unanswered: true)
        # A retry starts over; don't stack progress on the first attempt's.
        tracker.update!(progress: 0, error_count: 0)
        options = { cover: cover, redacted_field_keys: redacted_field_keys, hide_unanswered: hide_unanswered }

        name, content = I18n.with_locale(locale) do
          estimator = InputResponsesEstimator.new(
            phase,
            redacted_field_keys: redacted_field_keys,
            hide_unanswered: hide_unanswered,
            timeout: GotenbergClient::JOB_TIMEOUT_SECONDS
          )
          if estimator.split?
            ['input_responses.zip', render_parts(phase, part_size: estimator.respondents_per_part, **options)]
          else
            ['input_responses.pdf', render_single(phase, **options)]
          end
        end

        Export::ResultFile.create!(tracker: tracker, name: name, content: content)
        mark_as_complete!
      ensure
        # The result file stores its own copy. Big exports would otherwise
        # keep their temp files on the worker's disk until garbage collection.
        content&.close!
      end

      def handle_error(error)
        error_count > MAX_RETRY_COUNT ? expire : super
      end

      private

      def render_single(phase, **)
        pdf = InputResponsesGenerator.new(phase, **, on_progress: -> { track_progress }).generate_pdf
        track_progress # The unit for the Gotenberg render.
        pdf
      end

      def render_parts(phase, part_size:, cover:, **options)
        # The respondents of each part are fixed upfront: a response submitted
        # (drafts keep their early created_at) or deleted while the export runs
        # must not shift the later parts, or a respondent ends up in two parts
        # or in none.
        slices = InputResponsesGenerator.ordered_inputs(phase).pluck(:id).each_slice(part_size).to_a
        total = slices.sum(&:size)
        update_tracker_total(total + slices.size)
        zip_file = Tempfile.new(['input_responses', '.zip'])

        Zip::OutputStream.open(zip_file.path) do |zip|
          slices.each_with_index do |ids, index|
            offset = index * part_size
            pdf = render_part(phase, ids, offset, total, cover: cover, last: index == slices.size - 1, **options)
            begin
              zip.put_next_entry(part_name(offset, ids.size, total))
              zip.write(pdf.read)
            ensure
              pdf.close!
            end
            # The part's inputs plus its render.
            track_progress(ids.size + 1)
          end
        end

        zip_file
      rescue StandardError
        # perform's ensure never sees a ZIP that wasn't returned.
        zip_file&.close!
        raise
      end

      # A part is retried once on its own, so a Gotenberg hiccup late in a big
      # export does not throw away the parts already rendered.
      def render_part(phase, ids, offset, total, cover:, last:, **)
        attempts = 0
        begin
          attempts += 1
          InputResponsesGenerator.new(
            phase,
            **,
            cover: offset.zero? ? cover : cover.merge(include: false),
            inputs: InputResponsesGenerator.ordered_inputs(phase).where(id: ids),
            number_offset: offset,
            total: total,
            show_footer: last
          ).generate_pdf
        rescue GotenbergClient::Error, Faraday::Error
          retry if attempts < 2
          raise
        end
      end

      # input_responses_001-100.pdf, zero-padded to the width of the total so
      # the parts sort in order.
      def part_name(offset, size, total)
        width = [total.to_s.size, 3].max
        first = (offset + 1).to_s.rjust(width, '0')
        last = (offset + size).to_s.rjust(width, '0')
        "input_responses_#{first}-#{last}.pdf"
      end

      # Called on the final failure. Expire the Que job first (so the tracker
      # exposes the error via +job_errors+), then complete the tracker so the
      # frontend stops polling and a new export can be started.
      def expire
        super
        mark_as_complete!
      end

      def job_tracking_context
        arguments.first
      end

      # Same signature as +perform+. The +1 reserves a progress unit for the
      # Gotenberg render; a split export raises the total once the number of
      # parts is known.
      def estimate_tracker_total(phase, **_kwargs)
        phase.inputs_for_export.count + 1
      end
    end
  end
end
