# frozen_string_literal: true

module IdeaCustomFields
  class UpdateAllService
    # Lowercase only: the database stores ids in lowercase, and logic must point to them as stored.
    UUID_FORMAT = /\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/

    # Saving accepts exactly the logic the form builder can show and edit, also from the API and
    # MCP, so admins never get logic they can't see or change: the operators of
    # FormLogic::Conditions.builder_operator?, the same in jumps and display conditions. The
    # engine can run more (nested groups, `not`, gt/gte/lt/lte on scales); none of it is
    # supported for now. To support one, add it to the builder and allow it here in the same
    # change, so the two always match.
    # A rule is a single condition, or `all` or `any` of at most this many.
    MAX_CONDITIONS = 20

    attr_reader :custom_form, :custom_fields_params, :current_user, :errors

    def initialize(custom_form, current_user, custom_fields:, fields_last_updated_at: nil, form_save_type: nil, form_opened_at: nil, params_size: nil, activity_payload: {})
      @custom_form = custom_form
      @current_user = current_user
      @custom_fields_from_params = custom_fields || []
      @fields_last_updated_at = fields_last_updated_at
      @form_save_type = form_save_type
      @form_opened_at = form_opened_at
      @params_size = params_size
      @activity_payload = activity_payload
      @errors = {}
      @logic_params = {}
      @page_count = 0
      @field_count = 0
    end

    def update_all
      ActiveRecord::Base.transaction do
        # Concurrent saves of the same form wait here, so the stale check sees the other save's changes.
        @custom_form.lock! if @custom_form.persisted?
        validation_errors = validate
        raise UpdateAllFailedError, validation_errors if validation_errors

        update_fields!
        @custom_form.reload if @custom_form.persisted?
        update_logic!
        @custom_form.reload if @custom_form.persisted?
        update_form!
      end

      Result.success(IdeaCustomFieldsService.new(@custom_form).all_fields)
    rescue UpdateAllFailedError => e
      Result.failure(e.errors)
    end

    private

    def validate
      validate_stale_form_data!
      fields = @custom_fields_from_params.map do |field|
        CustomField.new(
          field.slice(:code, :key, :input_type, :title_multiloc, :description_multiloc, :required, :enabled, :ordering)
        ).tap(&:readonly!)
      end
      CustomFieldsValidationService.new.validate(fields, @custom_form.participation_context.pmethod)
    end

    # To try and avoid forms being overwritten with stale data, we check if the form has been updated since the form editor last loaded it
    # But ONLY if the FE sends the fields_last_updated_at param
    def validate_stale_form_data!
      return unless @fields_last_updated_at.present? &&
                    @custom_form.persisted? &&
                    @custom_form.fields_last_updated_at.to_i > @fields_last_updated_at.to_datetime.to_i

      raise UpdateAllFailedError, { form: [{ error: 'stale_data' }] }
    end

    def update_fields!
      idea_custom_fields_service = IdeaCustomFieldsService.new(@custom_form)
      fields = idea_custom_fields_service.all_fields
      fields_by_id = fields.index_by(&:id)
      given_fields = @custom_fields_from_params
      given_field_ids = given_fields.pluck(:id)

      delete_fields = []
      delete_fields = fields.reject { |field| given_field_ids.include?(field.id) } if @custom_form.persisted?
      delete_fields.each { |field| delete_field!(field) }

      processed_field_ids = []

      given_fields.each_with_index do |field_params, index|
        options_params = field_params.delete(:options)
        statements_params = field_params.delete(:matrix_statements)
        # Logic is written once all fields and options exist, as it points to them.
        logic_given = field_params.key?(:logic)
        logic_params = field_params.delete(:logic)

        if field_params[:id] && fields_by_id.key?(field_params[:id])
          field = fields_by_id[field_params[:id]]
          next unless update_field!(field, field_params, index)
        else
          field = create_field!(field_params, index)
          next unless field
        end

        update_options!(field, options_params, index) if options_params
        @logic_params[field.id] = logic_params if logic_given
        update_statements!(field, statements_params, index) if statements_params
        relate_map_config_to_field(field, field_params, index)
        processed_field_ids << field.id
        count_fields(field)
      end

      raise UpdateAllFailedError, @errors if @errors.present?

      CustomField.where(resource: @custom_form).bulk_reorder!(processed_field_ids)
    end

    def create_field!(field_params, index)
      participation_method = @custom_form.participation_context.pmethod
      if field_params['code'].nil? && participation_method.allowed_extra_field_input_types.exclude?(field_params['input_type'])
        @errors[index.to_s] = { input_type: [{ error: 'inclusion', value: field_params['input_type'] }] }
        return false
      end

      # A new field is created with the id the client sends, so ids stay the same across saves.
      id_error = new_id_error(CustomField, field_params[:id])
      if id_error
        @errors[index.to_s] = { id: [{ error: id_error }] }
        return false
      end

      create_params = field_params.to_h
      if create_params.key?('code') && !create_params['code'].nil?
        default_field = participation_method.default_fields(@custom_form).find do |field|
          field.code == create_params['code']
        end
        create_params['key'] = default_field.key
        create_params['answers_visible_to'] = default_field.answers_visible_to
      end

      field = CustomField.new(create_params.merge(resource: @custom_form))

      SideFxCustomFieldService.new.before_create(field, @current_user)
      if field.save
        SideFxCustomFieldService.new.after_create(field, @current_user)
        field
      else
        @errors[index.to_s] = field.errors.details
        false
      end
    end

    def new_id_error(model, id)
      return if id.nil?
      return 'invalid' unless UUID_FORMAT.match?(id.to_s)

      'taken' if model.exists?(id: id)
    end

    def update_field!(field, field_params, index)
      idea_custom_field_service = IdeaCustomFieldsService.new(@custom_form)
      field_params = idea_custom_field_service.remove_ignored_update_params(field_params)

      field.assign_attributes(field_params)
      return true unless field.changed?

      if field.save
        SideFxCustomFieldService.new.after_update(field, @current_user)
        field
      else
        @errors[index.to_s] = field.errors.details
        false
      end
    end

    # Overridden in CustomMaps::Patches::IdeaCustomFields::UpdateAllService
    def relate_map_config_to_field(_field, _field_params, _index); end

    def delete_field!(field)
      SideFxCustomFieldService.new.before_destroy(field, @current_user)
      field.destroy!
      SideFxCustomFieldService.new.after_destroy(field, @current_user)
      field
    end

    def update_options!(field, options_params, field_index)
      options = field.options
      options_by_id = options.index_by(&:id)
      given_ids = options_params.pluck(:id)

      deleted_options = options.reject { |option| given_ids.include?(option.id) }
      deleted_options.each { |option| delete_option!(option) }

      processed_option_ids = []

      options_params.each_with_index do |option_params, option_index|
        if option_params[:id] && options_by_id[option_params[:id]]
          option = options_by_id[option_params[:id]]
          next unless update_option!(option, option_params, field_index, option_index)
        else
          option = create_option!(option_params, field, field_index, option_index)
          next unless option
        end
        update_option_image!(option, option_params[:image_id])
        processed_option_ids << option.id
      end

      field.options.bulk_reorder!(processed_option_ids)
    end

    # Like a field, a new option is created with the id the client sends, which logic can point to.
    def create_option!(option_params, field, field_index, option_index)
      id_error = new_id_error(CustomFieldOption, option_params[:id])
      if id_error
        add_options_errors({ id: [{ error: id_error }] }, field_index, option_index)
        return false
      end

      option = CustomFieldOption.new(option_params.except('image_id').merge(custom_field: field))
      SideFxCustomFieldOptionService.new.before_create(option, @current_user)
      if option.save
        SideFxCustomFieldOptionService.new.after_create(option, @current_user)
        option
      else
        add_options_errors(option.errors.details, field_index, option_index)
        false
      end
    end

    def update_option_image!(option, image_id)
      return unless image_id

      if image_id == ''
        option.image&.destroy!
      else
        begin
          image = CustomFieldOptionImage.find(image_id)
          if image.custom_field_option.present? && image.custom_field_option != option
            image = image.dup
            image.save!
          end
          option.update!(image: image)
        rescue ActiveRecord::RecordNotFound
          # Catching this exception to stop the transaction failing if the image not found
        end
      end
    end

    def update_option!(option, option_params, field_index, option_index)
      update_params = option_params.except('image_id')
      option.assign_attributes(update_params)
      return true unless option.changed?

      SideFxCustomFieldOptionService.new.before_update(option, @current_user)
      if option.save
        SideFxCustomFieldOptionService.new.after_update(option, @current_user)
        option
      else
        add_options_errors(option.errors.details, field_index, option_index)
        false
      end
    end

    def delete_option!(option)
      CustomFields::Options::DestroyService.new.destroy!(option, @current_user)
    end

    def add_options_errors(options_errors, field_index, option_index)
      @errors[field_index.to_s] ||= {}
      @errors[field_index.to_s][:options] ||= {}
      @errors[field_index.to_s][:options][option_index.to_s] = options_errors
    end

    def update_statements!(field, statements_params, field_index)
      statements = field.matrix_statements
      statements_by_id = statements.index_by(&:id)
      given_ids = statements_params.pluck(:id)

      deleted_statements = statements.reject { |statement| given_ids.include?(statement.id) }
      deleted_statements.each { |statement| delete_statement!(statement) }

      processed_statement_ids = []

      statements_params.each_with_index do |statement_params, statement_index|
        if statement_params[:id] && statements_by_id[statement_params[:id]]
          statement = statements_by_id[statement_params[:id]]
          next unless update_statement!(statement, statement_params, field_index, statement_index)
        else
          statement = create_statement!(statement_params, field, field_index, statement_index)
          next unless statement
        end
        processed_statement_ids << statement.id
      end

      field.matrix_statements.bulk_reorder!(processed_statement_ids)
    end

    def create_statement!(statement_params, field, field_index, statement_index)
      id_error = new_id_error(CustomFieldMatrixStatement, statement_params[:id])
      if id_error
        add_statements_errors({ id: [{ error: id_error }] }, field_index, statement_index)
        return false
      end

      statement = CustomFieldMatrixStatement.new(statement_params.merge(custom_field: field))
      if statement.save
        SideFxCustomFieldMatrixStatementService.new.after_create(statement, @current_user)
        statement
      else
        add_statements_errors(statement.errors.details, field_index, statement_index)
        false
      end
    end

    def update_statement!(statement, statement_params, field_index, statement_index)
      statement.assign_attributes(statement_params)
      return statement unless statement.changed?

      if statement.save
        SideFxCustomFieldMatrixStatementService.new.after_update(statement, @current_user)
        statement
      else
        add_statements_errors(statement.errors.details, field_index, statement_index)
        false
      end
    end

    def delete_statement!(statement)
      statement.destroy!
      SideFxCustomFieldMatrixStatementService.new.after_destroy(statement, @current_user)
    end

    def add_statements_errors(statements_errors, field_index, statement_index)
      @errors[field_index.to_s] ||= {}
      @errors[field_index.to_s][:statements] ||= {}
      @errors[field_index.to_s][:statements][statement_index.to_s] = statements_errors
    end

    # Logic in the engine's format: a page has `jumps`, `next` and `display`, a question has
    # `display`. A field that isn't sent keeps its logic.
    def update_logic!
      fields = IdeaCustomFieldsService.new(@custom_form).all_fields
      logic = fields.each_with_object({}) do |field, result|
        field_logic = @logic_params.key?(field.id) ? plain_logic(@logic_params[field.id]) : field.logic
        result[field.id] = field_logic if field_logic.present?
      end
      logic = FormLogic::Pruner.new(fields).call(logic)
      logic = drop_unsupported_jumps(logic, fields)
      logic = drop_display(logic) unless display_conditions_allowed?

      logic_errors = logic_errors(fields, logic)
      if logic_errors.any?
        errors_by_index = fields.each_with_index.to_h { |field, index| [index.to_s, logic_errors[field.id] ? { logic: logic_errors[field.id] } : {}] }
        raise UpdateAllFailedError, errors_by_index
      end

      FormLogic::Store.write!(@custom_form, fields, logic) if @custom_form.persisted?
    end

    def plain_logic(value)
      value = value.to_unsafe_h if value.respond_to?(:to_unsafe_h)
      value.nil? ? {} : JSON.parse(value.to_json)
    end

    # Whether a question supports logic can change without the jumps changing (a copied multiselect
    # is no longer a legacy one, advanced survey logic is turned off), and the builder can't show or
    # remove such jumps, so they are dropped rather than refused. Without advanced survey logic,
    # the builder only shows a jump as a rule of its question (see advanced_jump?).
    def drop_unsupported_jumps(logic, fields)
      supported = fields.select { |field| supports_jumps?(field) }.to_set(&:id)
      logic.transform_values do |field_logic|
        next field_logic unless field_logic.is_a?(Hash) && field_logic['jumps'].is_a?(Array)

        jumps = field_logic['jumps'].select do |jump|
          next true unless jump.is_a?(Hash)
          next false if advanced_jump?(jump['when']) && !advanced_survey_logic?

          FormLogic::ReferenceWalker.references('jumps' => [jump])[:fields].all? { |id| supported.include?(id) }
        end
        jumps.any? ? field_logic.merge('jumps' => jumps) : field_logic.except('jumps')
      end
    end

    # Whether only the logic modal (advanced survey logic) can show the jump's condition: a group,
    # or a condition on several answers or on all of them ticked. Without it, the builder shows a
    # jump as a rule of its question on one answer, any other answer or no answer (parseRule in
    # front/app/components/FormBuilder/edit/logic.ts).
    def advanced_jump?(condition)
      return true if group?(condition)
      return false unless condition.is_a?(Hash)

      operator = condition['op']
      return false unless FormLogic::Conditions::LIST_OPERATORS.include?(operator)
      return false if FormLogic::Conditions::EXCLUDING_OPERATORS.include?(operator)

      operator == 'contains_all' || (condition['value'].is_a?(Array) && condition['value'].size > 1)
    end

    # { field id => [{ error:, path:, value: }] }
    def logic_errors(fields, logic)
      # Disabled questions keep their jumps, so they work again once enabled. Pages are never disabled.
      engine_fields = fields.map { |field| FormLogic::Field.from_custom_field(field, logic: {}).tap { |f| f.enabled = true } }
      errors = FormLogic::Validator.new(engine_fields, logic).call
      fields_by_id = fields.index_by(&:id)
      logic.each do |field_id, field_logic|
        field = fields_by_id[field_id]
        next unless field && field_logic.is_a?(Hash)

        field_errors = field.page? ? jump_errors(field_logic, fields_by_id) : (field_logic.keys - ['display']).map { |key| { error: :unknown_key, path: key } }
        field_errors += display_errors(field_logic, fields_by_id)
        # The Validator and the builder checks both refuse a negated condition.
        (errors[field_id] ||= []).concat(field_errors).uniq! if field_errors.any?
      end
      errors
    end

    # A jump's condition must be one the builder can show: a single condition or one group, each
    # condition with an operator the builder offers. Malformed conditions are left to
    # FormLogic::Validator.
    def jump_errors(page_logic, fields_by_id)
      return [] unless page_logic['jumps'].is_a?(Array)

      page_logic['jumps'].each_with_index.flat_map do |jump, index|
        next [] unless jump.is_a?(Hash)

        condition_errors(jump['when'], "jumps.#{index}.when") { |leaf| leaf_operator_error(leaf, source_type(leaf, fields_by_id)) }
      end
    end

    # A display condition must be one the builder's "Show this question/page when" control can
    # show: a single condition or one group, each with an operator it offers.
    def display_errors(field_logic, fields_by_id)
      condition_errors(field_logic['display'], 'display') { |leaf| leaf_operator_error(leaf, source_type(leaf, fields_by_id)) }
    end

    # Errors as { error:, path:, value: }. The block gives [code, value] or nil for a single
    # condition.
    def condition_errors(condition, path, &leaf_error)
      return [] unless condition.is_a?(Hash)
      return [{ error: :unsupported_condition, path: path }] if condition.key?('not')
      return [leaf_error_at(condition, path, &leaf_error)].compact unless group?(condition)

      key = condition.key?('all') ? 'all' : 'any'
      parts = condition[key]
      return [] unless parts.is_a?(Array)

      errors = parts.each_with_index.filter_map do |part, index|
        leaf_error_at(part, "#{path}.#{key}.#{index}", &leaf_error) if part.is_a?(Hash) && !part.keys.intersect?(FormLogic::Validator::GROUP_KEYS)
      end
      errors.unshift({ error: :too_many_conditions, path: path, value: parts.size }) if parts.size > MAX_CONDITIONS
      errors
    end

    def leaf_error_at(leaf, path)
      code, value = yield(leaf)
      return unless code

      error = { error: code, path: path }
      value.nil? ? error : error.merge(value: value)
    end

    def group?(condition)
      condition.is_a?(Hash) && (condition.key?('all') || condition.key?('any'))
    end

    # [code, value] or nil. Unknown operators are left to FormLogic::Validator.
    def leaf_operator_error(leaf, input_type)
      operator = leaf['op']
      return unless FormLogic::Conditions::OPERATORS.include?(operator)
      return if FormLogic::Conditions.builder_operator?(operator, input_type)

      [:unsupported_operator, operator]
    end

    # The input type of the condition's question; nil when it isn't in the form (the Validator
    # reports that).
    def source_type(leaf, fields_by_id)
      fields_by_id[leaf['field']]&.input_type
    end

    # Jumps on sentiment, number and matrix questions need advanced survey logic; the other
    # question types had jumps before that feature existed.
    def supports_jumps?(field)
      return false unless field.supports_logic?
      return advanced_survey_logic? if %w[sentiment_linear_scale number matrix_linear_scale].include?(field.input_type)

      true
    end

    def display_conditions_allowed?
      @custom_form.participation_context.pmethod.supports_form_logic? && advanced_survey_logic?
    end

    def advanced_survey_logic?
      AppConfiguration.instance.feature_activated?('advanced_survey_logic')
    end

    def drop_display(logic)
      logic.transform_values { |field_logic| field_logic.is_a?(Hash) ? field_logic.except('display') : field_logic }
    end

    def update_form!
      return unless @custom_form.persisted?

      @custom_form.fields_updated!
      activity_payload = {
        save_type: @form_save_type,
        pages: @page_count,
        fields: @field_count,
        params_size: @params_size,
        form_opened_at: @form_opened_at&.to_datetime,
        form_updated_at: @custom_form.updated_at&.to_datetime
      }.merge(@activity_payload)
      SideFxCustomFormService.new.after_update(@custom_form, @current_user, activity_payload)
    end

    def count_fields(field)
      case field.input_type
      when 'page'
        @page_count += 1
      else
        @field_count += 1
      end
    end

    # Result object for service responses
    class Result
      attr_reader :fields, :errors

      def initialize(success:, fields: nil, errors: nil)
        @success = success
        @fields = fields
        @errors = errors
      end

      def success?
        @success
      end

      def failure?
        !@success
      end

      def self.success(fields)
        new(success: true, fields: fields)
      end

      def self.failure(errors)
        new(success: false, errors: errors)
      end
    end

    class UpdateAllFailedError < RuntimeError
      attr_reader :errors

      def initialize(errors)
        super()
        @errors = errors
      end
    end
  end
end

IdeaCustomFields::UpdateAllService.prepend(CustomMaps::Patches::IdeaCustomFields::UpdateAllService)
