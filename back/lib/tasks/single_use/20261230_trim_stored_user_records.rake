# frozen_string_literal: true

# Removes user records and tokens from rows that only need a summary of them:
#
# - invites_imports.result: the list of invited users becomes their number, as in new imports. In
#   the errors, only the error and its rows stay: the front end reads the values right after the
#   import, never later.
# - activities.payload: the records of a user (`user`, `idea.author`, `job_args`), `user_email`, and
#   the token of a requested password reset.
# - report_builder_published_graph_data_units.data: the preview tokens of projects.
#
# Imports of the last hour are left as they are, because the front end can still be reading them.
# Only the data is written: no callbacks, and no `updated_at`. Re-runs are no-ops. The output and
# the report hold counts only.
#
# The activities are read in full, once per tenant, so run this outside busy hours.
#
#     rake single_use:trim_stored_user_records                     # dry run, all tenants
#     rake 'single_use:trim_stored_user_records[execute]'          # write, all tenants
#     rake 'single_use:trim_stored_user_records[execute,foo.com]'  # write, one tenant
namespace :single_use do
  desc "Remove stored user records and tokens from imports, activities and reports. Dry run unless passed 'execute'."
  task :trim_stored_user_records, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run(
      'trim_stored_user_records',
      args: args,
      description: 'removing stored user records and tokens',
      # Every tenant, finalized or not.
      tenants: Tenant.not_deleted,
      summary: method(:rake_20261230_print_totals)
    ) do |tenant, script|
      {
        'invites_imports' => :rake_20261230_trim_imports,
        'activities' => :rake_20261230_trim_activities,
        'published_graph_data_units' => :rake_20261230_trim_graph_data
      }.each do |table, trim|
        rows = send(trim, script.execute?)
        script.reporter.add_change(nil, nil, context: { tenant: tenant.host, table: table, rows: rows }) if rows.positive?
      rescue StandardError => e
        # The class only: some database errors quote the whole row.
        script.reporter.add_error(e.class.name, context: { tenant: tenant.host, table: table })
      end
    end
  end
end

def rake_20261230_trim_imports(execute)
  imports = InvitesImport.where(completed_at: ...1.hour.ago)
  imports.where("jsonb_typeof(result) = 'array' OR result ? 'errors'").find_each.count do |import|
    result = rake_20261230_trimmed_result(import.result)
    next false if result == import.result

    import.update_column(:result, result) if execute
    true
  end
end

def rake_20261230_trimmed_result(result)
  return { 'processed_count' => result.size } if result.is_a?(Array)

  result.merge('errors' => Array.wrap(result['errors']).map { |error| error.slice('error', 'row', 'rows') })
end

def rake_20261230_trim_activities(execute)
  # `user` is also checked for its type: only a whole record has to go.
  scope = Activity.where(<<~SQL.squish)
    jsonb_typeof(payload -> 'user') = 'object'
    OR jsonb_typeof(payload #> '{idea,author}') = 'object'
    OR payload ?| array['user_email', 'job_args']
    OR (action = 'requested_password_reset' AND payload ? 'token')
  SQL
  return scope.count unless execute

  scope.update_all(<<~SQL.squish)
    payload = (
      CASE WHEN jsonb_typeof(payload -> 'user') = 'object' THEN payload - 'user' ELSE payload END
      #- CASE WHEN jsonb_typeof(payload #> '{idea,author}') = 'object' THEN '{idea,author}'::text[] ELSE '{}'::text[] END
    ) - CASE WHEN action = 'requested_password_reset' THEN array['user_email', 'job_args', 'token'] ELSE array['user_email', 'job_args'] END
  SQL
end

def rake_20261230_trim_graph_data(execute)
  units = ReportBuilder::PublishedGraphDataUnit.where("data::text LIKE '%\"preview_token\":%'")
  units.find_each.count do |unit|
    data = rake_20261230_without_preview_tokens(unit.data)
    next false if data == unit.data

    unit.update_column(:data, data) if execute
    true
  end
end

def rake_20261230_without_preview_tokens(value)
  case value
  when Hash then value.except('preview_token').transform_values { |v| rake_20261230_without_preview_tokens(v) }
  when Array then value.map { |v| rake_20261230_without_preview_tokens(v) }
  else value
  end
end

def rake_20261230_print_totals(script)
  script.reporter.changes.group_by { |change| change[:context][:table] }.each do |table, changes|
    puts "   #{table}: #{changes.sum { |change| change[:context][:rows] }} row(s) on #{changes.size} tenant(s)"
  end
end
