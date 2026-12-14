# frozen_string_literal: true

module AdminApi
  # The Community Monitor survey as `/admin_api/v2` gives it: the sentiment
  # questions in the order of the survey, with fixed attributes only.
  class CommunityMonitorSurvey
    QUESTION_TYPE = 'sentiment_linear_scale'

    def initialize(phase = CommunityMonitorService.new.phase)
      @phase = phase
    end

    # @return [Hash, nil] nil when there is no survey: the monitor is off, has
    #   no phase, or its form has no saved field. A form with no saved field
    #   gets its default fields with a new id on each read, so it has no
    #   question that a caller can keep.
    def to_h
      return nil unless saved?

      {
        fields_last_updated_at: form.fields_last_updated_at.utc.iso8601,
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

    # The keys of the questions that each Community Monitor starts with.
    def standard_keys
      @standard_keys ||= @phase.pmethod
        .default_fields(CustomForm.new(participation_context: @phase))
        .select { |field| field.input_type == QUESTION_TYPE }
        .to_set(&:key)
    end
  end
end
