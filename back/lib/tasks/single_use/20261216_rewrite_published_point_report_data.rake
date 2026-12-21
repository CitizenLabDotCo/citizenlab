# frozen_string_literal: true

# Rewrites the published results of single "Drop pin" (point) questions in phase reports to the
# "Drop pins" (multipoint) format, so that the point code can be removed (TAN-9183).
#
# A published report keeps the results it had when it was published, and the point questions
# behind them are now multipoint questions. Each published widget with point results gets
# inputType multipoint, its pointResponses renamed to multipointResponses, and each answer turned
# from a GeoJSON Point into a MultiPoint holding that one position. Nothing else in the widget
# changes, so readers see the same map.
#
# Run this only after single_use:migrate_point_questions_to_multipoint. Saving a report republishes
# it from its questions as they are, so a question still of the point type would bring the point
# results back.
#
# A widget whose answers are not all Points with a valid position is left as it is and reported.
# Only the data is written: the widget keeps the date it was published. The report holds counts
# only: answer coordinates are personal data.
#
#     rake single_use:rewrite_published_point_report_data                     # dry run, all tenants
#     rake 'single_use:rewrite_published_point_report_data[execute]'          # rewrite, all tenants
#     rake 'single_use:rewrite_published_point_report_data[execute,foo.com]'  # rewrite, one tenant
namespace :single_use do
  desc "Rewrite published point question results in reports to the multipoint format. Dry run unless passed 'execute'."
  task :rewrite_published_point_report_data, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run(
      'rewrite_published_point_report_data',
      args: args,
      description: 'rewriting published point question results in reports to the multipoint format',
      # Every tenant, finalized or not: the point type is about to be removed.
      tenants: Tenant.not_deleted,
      summary: method(:rake_20261216_print_totals)
    ) do |tenant, script|
      ReportBuilder::PublishedGraphDataUnit.where("data ->> 'inputType' = 'point'").find_each do |unit|
        rake_20261216_rewrite_unit(tenant, unit, script)
      end
    end
  end
end

def rake_20261216_rewrite_unit(tenant, unit, script)
  responses = unit.data['pointResponses']
  context = { tenant: tenant.host, report_id: unit.report_id, graph_id: unit.graph_id }
  valid = responses.is_a?(Array) && responses.all? do |response|
    response.is_a?(Hash) && rake_20261216_point?(response['answer'])
  end
  if !valid
    script.reporter.add_error('not rewritten: the responses are not all Points with a valid position', context: context)
    return
  end

  data = unit.data.except('pointResponses').merge(
    'inputType' => 'multipoint',
    'multipointResponses' => responses.map do |response|
      response.merge('answer' => { 'type' => 'MultiPoint', 'coordinates' => [response['answer']['coordinates']] })
    end
  )
  # update_column writes no row, and says so, when republishing the report deleted the widget meanwhile.
  if script.execute? && !unit.update_column(:data, data)
    script.reporter.add_error('not rewritten: the widget no longer exists', context: context)
    return
  end
  script.reporter.add_change('point', 'multipoint', context: context.merge(responses: responses.size))
rescue StandardError => e
  # The class only: some database errors quote the whole row, answer coordinates included.
  script.reporter.add_error(e.class.name, context: context)
end

# A GeoJSON Point with a position: longitude, latitude and an optional altitude. The same rule as
# InputTypeStrategy::Multipoint#normalize_value, copied on purpose: this one-off rewrite must not
# change if the handling of live submissions does.
def rake_20261216_point?(answer)
  coordinates = answer.is_a?(Hash) && answer['type'] == 'Point' && answer['coordinates']
  coordinates.is_a?(Array) && coordinates.size.between?(2, 3) && coordinates.all?(Numeric)
end

# rubocop:disable Rails/Output -- run by hand at a terminal, like TenantScript itself.
def rake_20261216_print_totals(script)
  changes = script.reporter.changes
  puts "   Reports: #{changes.map { |change| change[:context][:report_id] }.uniq.size}, widgets: #{changes.size}, " \
       "responses: #{changes.sum { |change| change[:context][:responses] }}"
end
# rubocop:enable Rails/Output
