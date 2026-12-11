# frozen_string_literal: true

# Removes every jump that starts from a question whose input type does not support logic.
#
# Saving the form refuses such jumps, but jumps stored before (ranking logic, rules written through
# the API or outside the app) stay until the form is saved again, and the survey results still
# apply them. Ranking logic even makes the results fail when a response ranks options with and
# without a rule.
#
# Whether a question supports logic is asked of the question itself, as on save: rating questions and
# multiselect questions created before multiselect logic was discontinued keep theirs. Run it
# right after the release that added rating logic and kept the legacy multiselect logic, not
# before, or it clears those too.
#
# `TenantScript` owns the dry run, the tenant loop and the report.
#
#     rake single_use:clear_unsupported_logic                     # dry run, all tenants
#     rake 'single_use:clear_unsupported_logic[execute]'          # clear, all tenants
#     rake 'single_use:clear_unsupported_logic[execute,foo.com]'  # clear, one tenant
namespace :single_use do
  desc "Clear the jumps from questions whose input type does not support logic. Dry run unless passed 'execute'."
  task :clear_unsupported_logic, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run(
      'clear_unsupported_logic',
      args: args,
      description: 'clearing logic on input types that do not support it'
    ) do |tenant, script|
      CustomForm.where(id: FormLogicJump.select(:form_id)).find_each do |form|
        fields = CustomField.where(resource: form).includes(:options).order(:ordering).to_a
        fields_by_id = fields.index_by(&:id)
        logic = FormLogic::Store.read(form)
        cleared = logic.to_h do |owner_id, owner_logic|
          kept = Array(owner_logic['jumps']).select do |jump|
            FormLogic::ReferenceWalker.references('jumps' => [jump])[:fields].all? { |id| fields_by_id[id]&.supports_logic? }
          end
          [owner_id, kept.size == Array(owner_logic['jumps']).size ? owner_logic : owner_logic.merge('jumps' => kept)]
        end
        next if cleared == logic

        script.reporter.add_change(logic, cleared, context: { tenant: tenant.host, custom_form_id: form.id })
        next unless script.execute?

        FormLogic::Store.write!(form, fields, cleared)
      end
    end
  end
end
