# frozen_string_literal: true

# Survey logic is in the form_logic_* tables (FormLogic::Store). `custom_fields.logic` keeps a
# copy in the v1 shape, written from the rows.
#
# `sync_form_logic_rules` rebuilds the tables from `custom_fields.logic`. It filled them for forms
# saved before the tables existed. Once the rows are the source, run it only for forms saved by a
# release that wrote `custom_fields.logic` alone (after a rollback). Its report lists, per form,
# the rules created and what the normalizer dropped (rules that never fired, such as ones on
# deleted options).
#
#     rake single_use:sync_form_logic_rules                     # dry run, all tenants
#     rake 'single_use:sync_form_logic_rules[execute]'          # write, all tenants
#     rake 'single_use:sync_form_logic_rules[execute,foo.com]'  # write, one tenant
#
# `check_form_logic_rules` only reads: it reports every form whose rows would take respondents
# along other paths than `custom_fields.logic` (FormLogic::StoreCheck). Expect none: since
# `custom_fields.logic` is written from the rows, this checks that the rows survive the round
# trip through the v1 shape, as every save of the form builder makes them do.
#
#     rake single_use:check_form_logic_rules            # all tenants
#     rake 'single_use:check_form_logic_rules[foo.com]' # one tenant
namespace :single_use do
  forms_with_logic = lambda do
    form_ids = CustomField.where(resource_type: 'CustomForm').where("logic <> '{}'::jsonb").distinct.pluck(:resource_id) |
               FormLogicRule.distinct.pluck(:form_id)
    CustomForm.where(id: form_ids)
  end

  desc "Fill the form_logic_* tables from the stored logic. Dry run unless passed 'execute'."
  task :sync_form_logic_rules, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run('sync_form_logic_rules', args: args, description: 'writing form logic rows from the stored logic') do |tenant, script|
      forms_with_logic.call.find_each do |form|
        report = nil
        ActiveRecord::Base.transaction do
          report = FormLogic::Store.sync_from_stored!(form)
          rules = FormLogicRule.where(form_id: form.id).count
          script.reporter.add_create('form_logic_rules', { count: rules }, context: { tenant: tenant.host, custom_form_id: form.id })
          # The dry run writes and rolls back, so it also finds rows the database would refuse.
          raise ActiveRecord::Rollback unless script.execute?
        end
        report.each do |entry|
          script.reporter.add_change(
            entry[:rule], nil,
            context: { tenant: tenant.host, custom_form_id: form.id, custom_field_id: entry[:field_id], reason: entry[:reason] }
          )
        end
      rescue StandardError => e
        # One form that can't be stored must not stop the others.
        script.reporter.add_error("#{e.class}: #{e.message}", context: { tenant: tenant.host, custom_form_id: form.id })
      end
    end
  end

  desc 'Report forms whose form_logic_* rows differ from their stored logic.'
  task :check_form_logic_rules, %i[host] => [:environment] do |_t, args|
    TenantScript.run('check_form_logic_rules', args: { host: args[:host] }, description: 'comparing form logic rows with the stored logic') do |tenant, script|
      forms_with_logic.call.find_each do |form|
        diff = FormLogic::StoreCheck.diff(form)
        next unless diff

        puts "❌ #{tenant.host}, form #{form.id}: rows differ from the stored logic"
        script.reporter.add_error('rows differ from the stored logic', context: { tenant: tenant.host, custom_form_id: form.id, diff: diff })
      end
    end
  end
end
