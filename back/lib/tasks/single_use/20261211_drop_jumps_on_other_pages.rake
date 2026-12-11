# frozen_string_literal: true

# Lists, and with 'execute' removes, every jump whose condition uses a question that is not on the
# jump's page.
#
# Saving the form drops such jumps (FormLogic::Pruner), but jumps stored before (written through
# the API or the MCP server) stay until the form is saved again. Until then the survey still
# follows them. Removing one changes where respondents go, so look at the dry run first.
#
# `TenantScript` owns the dry run, the tenant loop and the report.
#
#     rake single_use:drop_jumps_on_other_pages                     # dry run, all tenants
#     rake 'single_use:drop_jumps_on_other_pages[execute]'          # remove, all tenants
#     rake 'single_use:drop_jumps_on_other_pages[execute,foo.com]'  # remove, one tenant
namespace :single_use do
  desc "Remove the jumps whose condition uses a question that is not on the jump's page. Dry run unless passed 'execute'."
  task :drop_jumps_on_other_pages, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run(
      'drop_jumps_on_other_pages',
      args: args,
      description: "removing jumps on questions that are not on the jump's page"
    ) do |tenant, script|
      CustomForm.where(id: FormLogicRule.where(action: 'jump').select(:form_id)).find_each do |form|
        fields = CustomField.where(resource: form).includes(:options).order(:ordering).to_a
        page_id = nil
        page_ids = fields.each_with_object({}) do |field, result|
          page_id = field.id if field.page?
          result[field.id] = page_id unless field.page?
        end

        logic = FormLogic::Store.read(form)
        cleaned = logic.to_h do |owner_id, owner_logic|
          kept = Array(owner_logic['jumps']).select do |jump|
            FormLogic::ReferenceWalker.references('jumps' => [jump])[:fields].all? { |id| page_ids[id] == owner_id }
          end
          next [owner_id, owner_logic] if kept.size == Array(owner_logic['jumps']).size

          [owner_id, kept.any? ? owner_logic.merge('jumps' => kept) : owner_logic.except('jumps')]
        end
        next if cleaned == logic

        script.reporter.add_change(logic, cleaned, context: { tenant: tenant.host, custom_form_id: form.id })
        next unless script.execute?

        FormLogic::Store.write!(form, fields, cleaned)
      end
    end
  end
end
