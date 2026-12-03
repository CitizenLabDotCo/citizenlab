module CustomFields
  module Options
    class DestroyService
      include SideFxHelper

      def destroy!(option, user = nil)
        ActiveRecord::Base.transaction do
          delete_option_answers(option)
          option.destroy!
          update_form_logic(option)
        end

        log_destroy_activity(option, user)
        option
      end

      def destroy(option, user = nil)
        destroy!(option, user)
      rescue ActiveRecord::RecordNotDestroyed
        option
      end

      private

      def delete_option_answers(option)
        cf = option.custom_field

        if cf.resource_type == 'User'
          CustomFieldService.new.delete_custom_field_option_values(option.key, cf)
        elsif cf.resource_type == 'CustomForm'
          delete_ranking_option_from_ideas(option) if cf.input_type == 'ranking'
        end
      end

      def update_form_logic(option)
        cf = option.custom_field

        return unless cf.resource_type == 'CustomForm' && cf.supports_options? && cf.logic?

        logic = FormLogic::ReferenceWalker.drop_option(cf.logic, option.id)
        return if logic == cf.logic

        cf.update!(logic: logic)
        FormLogic::Store.sync_from_stored!(cf.resource)
      end

      def delete_ranking_option_from_ideas(option)
        field_key = option.custom_field.key

        ::CustomFieldAnswer
          .where(answerable_type: 'Idea', key: field_key)
          .where('value ? :option_key', option_key: option.key)
          .update_all("value = value - '#{option.key}'")
      end

      def log_destroy_activity(option, user)
        serialized_option = clean_time_attributes(option.attributes)
        LogActivityJob.perform_later(
          encode_frozen_resource(option),
          'deleted',
          user,
          Time.now.to_i,
          payload: { custom_field_option: serialized_option }
        )
      end
    end
  end
end
