# frozen_string_literal: true

module AdminApi
  # Adds or changes sentiment questions of the Community Monitor survey.
  #
  # IdeaCustomFields::UpdateAllService deletes each field that is not in its
  # list, with its answers. So this class always gives it every saved field: a
  # question that the request does not name stays as it is.
  class CommunityMonitorSurveyChange
    ATTRIBUTES = %w[id title_multiloc category enabled].freeze
    ECHOED = %w[id code key input_type title_multiloc description_multiloc required enabled].freeze
    # What a new question takes from a question of the survey, so that it asks
    # in the same way.
    COPIED = %w[maximum ask_follow_up] + (1..5).map { |step| "linear_scale_label_#{step}_multiloc" }

    class Refused < StandardError
      attr_reader :code, :details

      def initialize(code, details = nil)
        @code = code
        @details = details
        super(code)
      end
    end

    # @param survey [Hash] `fields_last_updated_at` and `questions`
    # @param activity_payload [Hash] who asked, for the activity of the form
    def initialize(survey, activity_payload:, phase: CommunityMonitorService.new.phase)
      @survey = survey.is_a?(Hash) ? survey.deep_stringify_keys : {}
      @activity_payload = activity_payload
      @current = CommunityMonitorSurvey.new(phase)
    end

    # @raise [Refused] with the code `no_survey`, `invalid` or `stale`
    def call
      raise Refused, 'no_survey' unless @current.saved?

      ActiveRecord::Base.transaction do
        form.lock!
        @fields = IdeaCustomFieldsService.new(form).all_fields
        validate!
        save!
      end
    end

    private

    def form = @current.form

    def questions = @survey['questions']

    def validate!
      errors = {}
      errors['fields_last_updated_at'] = [{ error: 'invalid' }] unless changed_at
      if questions.is_a?(Array) && questions.any?
        questions.each_with_index do |question, index|
          question_errors = question_errors(question)
          errors[index.to_s] = question_errors if question_errors.any?
        end
      else
        errors['questions'] = [{ error: 'blank' }]
      end
      raise Refused.new('invalid', errors) if errors.any?
    end

    def changed_at
      value = @survey['fields_last_updated_at']
      value.is_a?(String) && Time.iso8601(value)
    rescue ArgumentError
      nil
    end

    def question_errors(question)
      return { base: [{ error: 'invalid' }] } unless question.is_a?(Hash)

      errors = {}
      unknown = question.keys - ATTRIBUTES
      errors[:base] = unknown.map { |name| { error: 'unknown_attribute', value: name } } if unknown.any?
      add_error(errors, :id, id_error(question['id']))
      add_error(errors, :title_multiloc, title_error(question))
      add_error(errors, :category, category_error(question))
      add_error(errors, :enabled, 'invalid') if question.key?('enabled') && [true, false].exclude?(question['enabled'])
      errors
    end

    def add_error(errors, attribute, error)
      errors[attribute] = [{ error: error }] if error
    end

    def id_error(id)
      return 'invalid' unless IdeaCustomFields::UpdateAllService::UUID_FORMAT.match?(id.to_s)
      return 'duplicate' if questions.count { |question| question.is_a?(Hash) && question['id'] == id } > 1

      'not_a_question' if saved_field(id) && saved_field(id).input_type != CommunityMonitorSurvey::QUESTION_TYPE
    end

    def title_error(question)
      title = question['title_multiloc']
      return (saved_field(question['id']) ? nil : 'blank') unless question.key?('title_multiloc')
      return 'invalid' unless title.is_a?(Hash) && title.values.all?(String)
      # A blank text would replace the stored text of its language.
      return 'blank' if title.empty? || title.values.any?(&:blank?)

      'invalid_locale' if (title.keys - AppConfiguration.instance.settings('core', 'locales')).any?
    end

    def category_error(question)
      saved = saved_field(question['id'])
      return (saved ? nil : 'blank') unless question.key?('category')
      return 'inclusion' unless CustomField::QUESTION_CATEGORIES.include?(question['category'])

      # The category follows the page of a question: see #place_of.
      'cannot_change' if saved && saved.question_category != question['category']
    end

    def saved_field(id)
      @fields.find { |field| field.id == id }
    end

    def save!
      list = all_fields
      missing = @fields.map(&:id) - list.pluck('id')
      raise "would delete the fields #{missing.join(', ')}" if missing.any?

      result = IdeaCustomFields::UpdateAllService.new(
        form, nil,
        custom_fields: list,
        fields_last_updated_at: @survey['fields_last_updated_at'],
        form_save_type: 'manual',
        activity_payload: @activity_payload
      ).update_all
      return if result.success?

      stale = Array(result.errors[:form]).any? { |error| error[:error] == 'stale_data' }
      raise Refused.new(stale ? 'stale' : 'invalid', stale ? nil : by_question(result.errors, list))
    end

    # The service gives the place of a field in its list: the request has its own.
    def by_question(errors, list)
      errors.to_h.transform_keys do |key|
        id = key.to_s.match?(/\A\d+\z/) && list[key.to_s.to_i]&.dig('id')
        place = id && questions.index { |question| question['id'] == id }
        place ? place.to_s : key.to_s
      end
    end

    # Every saved field, with the changes of the request, and the new questions
    # in their place.
    def all_fields
      list = @fields.map { |field| echo(field) }
      questions.each do |question|
        saved = list.find { |field| field['id'] == question['id'] }
        if saved
          saved.merge!(changes(question, saved))
        else
          list.insert(place_of(list, question['category']), new_question(question))
        end
      end
      list
    end

    def echo(field)
      field.attributes.slice(*ECHOED).with_indifferent_access
    end

    def changes(question, saved)
      changes = question.slice('enabled')
      changes['title_multiloc'] = saved['title_multiloc'].merge(question['title_multiloc']) if question.key?('title_multiloc')
      changes
    end

    def new_question(question)
      template = @fields.find { |field| field.input_type == CommunityMonitorSurvey::QUESTION_TYPE }
      template ||= @current.default_questions.first
      {
        id: question['id'],
        input_type: CommunityMonitorSurvey::QUESTION_TYPE,
        title_multiloc: question['title_multiloc'],
        question_category: question['category'],
        enabled: question.fetch('enabled', true),
        required: false,
        **template.attributes.slice(*COPIED)
      }.with_indifferent_access
    end

    # The form builder takes the category of a question from the key of its
    # page, on each save. So a new question goes to the end of the page of its
    # category, and gets that page when the survey has none.
    def place_of(list, category)
      page = page_of(list, category) || add_page(list, category)
      list.each_index.find { |index| index > page && list[index]['input_type'] == 'page' }
    end

    def page_of(list, category)
      return list.index { |field| field['key'] == "page_#{category}" } unless category == 'other'

      last = list[0...-1].rindex { |field| field['input_type'] == 'page' }
      last unless category_page?(list[last])
    end

    def category_page?(field)
      CustomField::QUESTION_CATEGORIES.any? { |category| field['key'] == "page_#{category}" }
    end

    # @return [Integer] the place of the new page, before the end page
    def add_page(list, category)
      default = @current.default_fields.find { |field| field.key == "page_#{category}" }
      title = MultilocService.new.i18n_to_multiloc("custom_fields.community_monitor.question_categories.#{category}")
      page = { id: SecureRandom.uuid, input_type: 'page', page_layout: 'default', title_multiloc: title }
      page.merge!(default.attributes.slice('code', 'key', 'title_multiloc').symbolize_keys) if default
      list.insert(list.size - 1, page.with_indifferent_access)
      list.size - 2
    end
  end
end
