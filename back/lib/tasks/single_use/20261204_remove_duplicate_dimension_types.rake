# frozen_string_literal: true

# Keeps one row of each analytics dimension type, and removes the copies and the types that are
# no longer in `PopulateDimensionsService.types` (TAN-9259).
#
# A unique index on (name, parent) that treats NULL parents as distinct let the types without a
# parent be stored many times over. The participations view joins the types by name, so each
# copy repeats every matching row: its queries get slow, and counts that are not distinct are too
# high.
#
# Run it after the release in which `populate_types` inserts only the missing types. Re-running it
# is safe. Its report gives, per tenant, the rows before and after and the unused types removed.
#
# It also lists, without changing them, the published participation widgets that show votes, and
# writes that list to a `_widgets_to_check` JSON file. Their stored counts may be too high, but
# only on tenants that had copies of `basket` when the report was published: the list covers every
# tenant, so it is wider than that.
#
#     rake single_use:remove_duplicate_dimension_types                     # dry run, all tenants
#     rake 'single_use:remove_duplicate_dimension_types[execute]'          # write, all tenants
#     rake 'single_use:remove_duplicate_dimension_types[execute,foo.com]'  # write, one tenant
#
# The migration 20261207180000_make_dimension_types_unique_with_null_parents removes any copies
# this did not reach, and adds a unique index that refuses them.

namespace :single_use do
  desc "Remove copies of analytics dimension types, and the types no longer used. Dry run unless passed 'execute'."
  task :remove_duplicate_dimension_types, %i[execute host] => [:environment] do |_t, args|
    listed = Analytics::PopulateDimensionsService.types.as_json
    reports_to_check = []

    # Stored widget data keeps the counts of its publish date, so a participation widget published
    # while the copies existed may show too many votes. Listed only: correcting them is separate work.
    summary = lambda do |script|
      widgets_file = script.report_file.sub(/\.json\z/, '_widgets_to_check.json')
      File.write(widgets_file, JSON.pretty_generate(reports_to_check))
      next if reports_to_check.empty?

      puts "\n   ⚠️  Published participation widgets with votes, to check for inflated counts:"
      reports_to_check.group_by { |row| row[:host] }.each do |host, rows|
        puts "\n      #{host}"
        rows.each { |row| puts "         report #{row[:report_id]}, widget #{row[:graph_id]}" }
      end
      puts "\n   📝 Widgets to check: #{widgets_file}"
    end

    TenantScript.run(
      'remove_duplicate_dimension_types',
      args: args,
      description: 'removing copies of analytics dimension types and types no longer used',
      tenants: Tenant.not_deleted,
      summary: summary
    ) do |tenant, script|
      # Ordered, so that a dry run and the real run keep the same row of each type.
      groups = Analytics::DimensionType.order(:id).group_by { |type| [type.name, type.parent] }
      copies = groups.values.flat_map { |types| types.drop(1) }
      unused = groups.reject { |(name, parent), _| listed.include?({ 'name' => name, 'parent' => parent }) }.values.map(&:first)

      if copies.any?
        rows = groups.values.sum(&:size)
        copies_by_type = copies.group_by { |type| [type.name, type.parent].compact.join('/') }.transform_values(&:size)
        script.reporter.add_change(rows, rows - copies.size - unused.size, context: { tenant: tenant.host, copies_removed: copies_by_type })
      end

      unused.each do |type|
        script.reporter.add_delete(type.class.name, type.id, context: { tenant: tenant.host, name: type.name, parent: type.parent })
      end

      Analytics::DimensionType.where(id: copies + unused).delete_all if script.execute?

      ReportBuilder::PublishedGraphDataUnit.includes(report: :layout).find_each do |unit|
        node = unit.report.layout&.craftjs_json&.dig(unit.graph_id)
        next unless node.is_a?(Hash) && node.dig('type', 'resolvedName') == 'ParticipationWidget'

        # The widget's data holds the votes twice (Queries::Analytics::Participation): third, the
        # series of its period; sixth, the total of its comparison period, if it has one.
        votes = unit.data.is_a?(Array) ? unit.data.values_at(2, 5).grep(Array).flatten : []
        next unless votes.any? { |row| row.is_a?(Hash) && row['count'].to_i.positive? }

        reports_to_check << { host: tenant.host, report_id: unit.report_id, graph_id: unit.graph_id }
      end
    end
  end
end
