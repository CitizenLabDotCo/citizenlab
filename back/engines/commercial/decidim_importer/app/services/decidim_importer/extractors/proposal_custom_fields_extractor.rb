# frozen_string_literal: true

module DecidimImporter
  module Extractors
    # decidim-awesome proposal custom fields ──▶ custom questions of the project's input form, and each
    # imported idea's answers to them.
    #
    # The bundle carries the fields as parsed from each proposal's body: `body_custom_fields` (per locale,
    # an array of `{ "title", "value" }`) for the public fields and `private_body_custom_fields` (an
    # array, not translated) for the admin-only ones. It doesn't carry the fields' definitions (the
    # component's awesome config), so the questions are derived from the labels found in the answers:
    # one multiline text question per distinct label in a project, `answers_visible_to: 'public'` for a
    # public field and `'moderators'` for a private one. The idea body already holds a readable version
    # of the public fields only (the bundle builds it), so nothing private ends up in it.
    #
    # Ideation forms belong to the project (ideation is transitive), and a persisted form replaces the
    # default one, so the form also gets the built-in ideation fields. Runs after the proposals
    # extractor, so the ideas resolve.
    class ProposalCustomFieldsExtractor < BaseExtractor
      COLUMNS = {
        uid: 'uid',
        process: 'decidim_participatory_process',
        public_fields: 'body_custom_fields',
        private_fields: 'private_body_custom_fields'
      }.freeze
      INPUT_TYPE = 'multiline_text'

      # @param private_fields [Boolean] when false, the private fields are left out (no question, no answer).
      # @param platform_locales [Array<String>] the tenant's locales, for the texts of the built-in fields
      #   (the template is built outside any tenant). The primary locale when empty.
      def initialize(*, private_fields: true, platform_locales: [], **)
        super(*, **)
        @private_fields = private_fields
        @platform_locales = platform_locales
      end

      # @return [Array<Record>] the input forms created, one per project with custom fields.
      def run
        rows.group_by { |row| present_value(row[COLUMNS[:process]]) }.filter_map do |process_uid, project_rows|
          build_project_form(process_uid, project_rows)
        end
      end

      private

      def build_project_form(process_uid, project_rows)
        project = ref_map.fetch(process_uid)
        answers_by_idea = project_rows.filter_map { |row| idea_answers(row) }
        return nil if project.nil? || answers_by_idea.none? { |_idea, answers| answers.any? }

        form = Record.new('custom_form', {})
        form.reference('participation_context', project)
        ref_map.register("#{process_uid}-input-form", form)

        questions = register_fields(form, process_uid, answers_by_idea)
        answers_by_idea.each do |idea, answers|
          answers.each do |answer|
            field = questions[answer[:identity]]
            register_answer(idea, field.attributes['key'], answer[:value], custom_field: field) if answer[:value]
          end
        end
        form
      end

      # `[idea, answers]` for a proposal whose idea was imported, each answer being
      # `{ identity: [visibility, label, occurrence], title_multiloc:, value: }`. The occurrence tells
      # apart two fields of a form that share a label.
      def idea_answers(row)
        idea = ref_map.fetch(present_value(row[COLUMNS[:uid]]))
        return nil if idea.nil?

        answers = public_answers(row)
        answers += private_answers(row) if @private_fields
        [idea, answers]
      end

      # The fields of the proposal's main locale (the primary locale when present), titled in every
      # locale whose field list lines up with it.
      def public_answers(row)
        by_locale = parsed_fields(row[COLUMNS[:public_fields]])
        return [] unless by_locale.is_a?(Hash)

        by_locale = by_locale.to_h { |locale, fields| [locale_mapper.map(locale), labelled(fields)] }.compact_blank
        main_locale = by_locale.key?(primary_locale) ? primary_locale : by_locale.keys.first
        return [] unless main_locale

        main = by_locale[main_locale]
        with_occurrence(main).each_with_index.map do |(field, occurrence), index|
          titles = by_locale.select { |_locale, fields| fields.size == main.size }
            .transform_values { |fields| fields[index][:label] }
          { identity: ['public', field[:label], occurrence], title_multiloc: titles, value: field[:value] }
        end
      end

      def private_answers(row)
        fields = parsed_fields(row[COLUMNS[:private_fields]])
        return [] unless fields.is_a?(Array)

        with_occurrence(labelled(fields)).map do |field, occurrence|
          { identity: ['moderators', field[:label], occurrence], title_multiloc: { primary_locale => field[:label] },
            value: field[:value] }
        end
      end

      # Each field with the number of earlier fields sharing its label.
      def with_occurrence(fields)
        seen = Hash.new(0)
        fields.map do |field|
          occurrence = seen[field[:label]]
          seen[field[:label]] += 1
          [field, occurrence]
        end
      end

      def parsed_fields(value)
        Parsing.parse_json(value)
      end

      # The fields with a label, as `{ label:, value: }` (value nil when blank).
      def labelled(fields)
        Array(fields).filter_map do |field|
          next unless field.is_a?(Hash)

          label = present_value(field['title'])
          { label: label, value: present_value(field['value']) } if label
        end
      end

      # The form's fields: the built-in ideation fields, then one question per distinct field in the order
      # they first appear, then the end page. Returns the questions keyed by identity.
      def register_fields(form, process_uid, answers_by_idea)
        locales = @platform_locales.presence || [primary_locale]
        default_fields = ParticipationMethod::Ideation.new(nil).default_fields(nil, locales:)
        form_end = default_fields.pop
        default_fields.each_with_index do |field, index|
          register_field(form, "#{process_uid}-input-form-field-#{index}", default_field_attributes(field, index))
        end

        questions = {}
        ordering = default_fields.size
        answers_by_idea.flat_map(&:last).each do |answer|
          identity = answer[:identity]
          if (question = questions[identity])
            merge_titles(question, answer[:title_multiloc])
            next
          end

          questions[identity] = register_field(
            form, "#{process_uid}-input-form-question-#{questions.size}", question_attributes(answer, ordering, questions)
          )
          ordering += 1
        end

        register_field(form, "#{process_uid}-input-form-end", default_field_attributes(form_end, ordering))
        questions
      end

      def register_field(form, uid, attributes)
        field = Record.new('custom_field', attributes)
        field.reference('resource', form)
        ref_map.register(uid, field)
      end

      def default_field_attributes(field, ordering)
        field.attributes.except('id', 'resource_id', 'resource_type', 'created_at', 'updated_at')
          .compact.merge('ordering' => ordering)
      end

      def question_attributes(answer, ordering, questions)
        visibility, label = answer[:identity]
        {
          'key' => unique_key(label, questions),
          'input_type' => INPUT_TYPE,
          'title_multiloc' => answer[:title_multiloc].dup,
          'description_multiloc' => {},
          'answers_visible_to' => visibility,
          'required' => false,
          'enabled' => true,
          'ordering' => ordering
        }
      end

      # Locales a later proposal titles that the first one didn't.
      def merge_titles(question, titles)
        question.attributes['title_multiloc'].reverse_merge!(titles)
      end

      def unique_key(label, questions)
        taken = questions.values.map { |field| field.attributes['key'] }
        service = CustomFieldService.new
        key = service.keyify(label)
        key = service.keyify(label) while taken.include?(key)
        key
      end
    end
  end
end
