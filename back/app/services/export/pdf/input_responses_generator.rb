# frozen_string_literal: true

module Export
  module Pdf
    # Builds the "input responses" PDF: a branded cover page followed by one
    # card per response. Answers are formatted with the shared export field
    # visitor (so every question type is supported consistently with the xlsx
    # export), and rendered to PDF via Gotenberg (HTML -> Chromium). Works for
    # any participation method whose pmethod supports_input_pdf_export?.
    class InputResponsesGenerator
      # cover_only renders just the cover page (used by the live preview); it
      # skips loading responses entirely. on_progress is called once per input
      # processed (used by the async export job to tick its tracker).
      #
      # A large export is rendered as several parts, one Gotenberg call each:
      # inputs is then a slice of +ordered_inputs+, number_offset keeps the
      # respondent numbers running across parts, total is the phase-wide count
      # shown on the cover and footer, and show_footer is only set on the last
      # part.
      def initialize(
        phase,
        cover:,
        redacted_field_keys: [],
        cover_only: false,
        hide_unanswered: true,
        inputs: nil,
        number_offset: 0,
        total: nil,
        show_footer: true,
        on_progress: nil
      )
        @phase = phase
        @cover = cover
        @redacted_field_keys = Array(redacted_field_keys).to_set
        @cover_only = cover_only
        @hide_unanswered = hide_unanswered
        @inputs_scope = inputs
        @number_offset = number_offset
        @total = total
        @show_footer = show_footer
        @on_progress = on_progress
      end

      # The order respondents are numbered in. The id tie-break keeps the order
      # stable when slicing with offset/limit.
      def self.ordered_inputs(phase)
        phase.inputs_for_export.order(:created_at, :id)
      end

      # Only the full render (background job) gets the long timeout by default.
      # Callers rendering a small sample in a web request pass the short one.
      def generate_pdf(timeout: nil)
        timeout ||= @cover_only ? GotenbergClient::DEFAULT_TIMEOUT_SECONDS : GotenbergClient::JOB_TIMEOUT_SECONDS
        GotenbergClient.new(timeout: timeout).render_html_to_pdf(render_html)
      end

      private

      attr_reader :phase, :cover

      # The full export column set (id, form questions, author, meta and user
      # fields, participant location), assembled by the builder shared with the xlsx export. Redaction
      # is applied per field, so redacting a question also drops its matrix
      # statements and free-text answers.
      def fields
        @fields ||= report_fields.all
      end

      def report_fields
        @report_fields ||= Export::InputReportFields.new(phase, redacted_field_keys: @redacted_field_keys)
      end

      def inputs
        @inputs ||= (@inputs_scope || self.class.ordered_inputs(phase))
          .includes(*Export::InputReportFields::EAGER_LOADS, *ParticipationTrackingService.export_includes(phase.project))
          .to_a
      end

      def respondents
        inputs.map.with_index do |input, index|
          {
            number: @number_offset + index + 1,
            date: I18n.l(input.created_at.to_date),
            answers: answers_for(input)
          }.tap { @on_progress&.call }
        end
      end

      # hide_unanswered only drops skipped form questions: an empty computed or
      # user column (e.g. no author) still shows as "No answer".
      def answers_for(input)
        fields.filter_map do |field|
          answer = format_answer(field.value_from(input))
          next if @hide_unanswered && answer.blank? && report_fields.form_question?(field)

          { question: field.column_header, answer: answer }
        end
      end

      # Timestamps read as Time objects for the xlsx cell format; render them
      # as localized dates in the pdf.
      def format_answer(value)
        case value
        when ActiveSupport::TimeWithZone, Time, DateTime
          I18n.l(value.to_date)
        else
          value.to_s
        end
      end

      def render_html
        render_template(
          'export/pdf/input_responses',
          cover: cover,
          respondents: @cover_only ? [] : respondents,
          total: @total || (@cover_only ? exportable_count : inputs.size),
          cover_only: @cover_only,
          show_footer: @show_footer,
          colors: palette
        )
      end

      def render_template(template, **locals)
        ActionController::Base.new.render_to_string(
          template: template,
          layout: false,
          locals: locals
        )
      end

      def palette
        Export::Pdf::BrandColors.palette
      end

      # Cheap count for the cover preview (avoids loading every response).
      def exportable_count
        phase.inputs_for_export.count
      end
    end
  end
end
