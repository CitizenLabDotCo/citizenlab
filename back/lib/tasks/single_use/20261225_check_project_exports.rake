# frozen_string_literal: true

# Exports every project and checks that an import would take the template. It imports
# nothing, and writes nothing but its report file.
#
# The export builds its records from ProjectCopyService::Schema and the import refuses
# what is not in it, so this shows whether the two agree on the projects of a cluster.
# Each project is exported without inputs, as a copy on the same platform, with inputs and
# anonymized users, and with inputs and their real users. The exports with inputs are the
# slow ones. A project with an internal role is not copied to another platform, so it is
# only exported as a copy on the same platform.
#
# `TenantScript` owns the tenant loop and the report. It prints its dry run banner,
# which is right: there is nothing to execute.
#
#     rake single_use:check_project_exports                           # all finalized tenants
#     rake 'single_use:check_project_exports[foo.com]'                # one tenant
#     rake 'single_use:check_project_exports[,without_inputs]'        # all finalized tenants, no exports with inputs
#     rake 'single_use:check_project_exports[foo.com,without_inputs]' # one tenant, no exports with inputs
namespace :single_use do
  desc 'Export every project and check that an import would take the template. Writes only its report.'
  task :check_project_exports, %i[host inputs] => [:environment] do |_t, args|
    modes = [{}, { local_copy: true }]
    unless args[:inputs] == 'without_inputs'
      modes << { include_ideas: true }
      modes << { include_ideas: true, anonymize_users: false }
    end
    checked = { projects: 0, exports: 0 }
    summary = ->(_script) { puts "   Projects: #{checked[:projects]}, exports: #{checked[:exports]}" }

    TenantScript.run(
      'check_project_exports',
      args: args,
      description: 'exporting every project and checking the template',
      summary: summary
    ) do |tenant, script|
      Project.find_each do |project|
        checked[:projects] += 1
        project_modes = project.internal_role ? modes.select { |mode| mode[:local_copy] } : modes
        project_modes.each do |mode|
          checked[:exports] += 1
          service = ProjectCopyService.new
          service.refuse_unsupported_template!(service.export(project, **mode), **mode.slice(:local_copy))
        rescue StandardError => e
          puts "❌ #{tenant.host}, project #{project.id}, #{mode}: #{e.class}"
          script.reporter.add_error(
            "#{e.class}: #{e.message.truncate(500)}",
            context: { tenant: tenant.host, project_id: project.id, mode: mode }
          )
        end
      end
    end
  end
end
