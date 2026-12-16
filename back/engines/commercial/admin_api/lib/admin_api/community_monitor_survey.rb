# frozen_string_literal: true

module AdminApi
  # The Community Monitor survey as `/admin_api/v2` gives it: only the
  # sentiment questions, with fixed attributes.
  class CommunityMonitorSurvey
    QUESTION_TYPE = 'sentiment_linear_scale'

    def initialize(phase = CommunityMonitorService.new.phase)
      @phase = phase
    end

    # @return [Hash, nil] nil without a saved form: its default fields get a
    #   new id on each read, so a caller cannot keep them.
    def to_h
      return nil unless saved?

      {
        fields_last_updated_at: form.fields_last_updated_at.utc.iso8601,
        accepting_submissions: @phase.submission_enabled,
        questions: questions.map { |question| question_hash(question) }
      }
    end

    def saved?
      form.present? && form.persisted? && form.custom_fields.exists?
    end

    def form
      @form ||= @phase&.custom_form
    end

    def questions
      IdeaCustomFieldsService.new(form).all_fields.select { |field| field.input_type == QUESTION_TYPE }
    end

    # The fields that each Community Monitor starts with, not saved.
    def default_fields
      @default_fields ||= @phase.pmethod.default_fields(CustomForm.new(participation_context: @phase))
    end

    def default_questions
      default_fields.select { |field| field.input_type == QUESTION_TYPE }
    end

    private

    def question_hash(question)
      {
        id: question.id,
        key: question.key,
        standard: standard_keys.include?(question.key),
        title_multiloc: question.title_multiloc,
        category: question.question_category,
        enabled: question.enabled
      }
    end

    def standard_keys
      @standard_keys ||= default_questions.to_set(&:key)
    end
  end
end
