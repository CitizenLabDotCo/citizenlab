# frozen_string_literal: true

# Turns every single "Drop pin" (point) question into a "Drop pins" (multipoint) question limited
# to one location, and rewrites its answers, drafts included, from a GeoJSON Point to a MultiPoint
# holding that one position (TAN-9183).
#
# It also rewrites the Point answers already on multipoint questions. A survey submitted while the
# task converted its question can leave one, so a second run picks up what the first one missed.
#
# Each form is migrated in one transaction. When a question is converted, the form's
# fields_last_updated_at is bumped, so a form builder opened before the run gets a stale data error
# instead of saving the point question back. A form with a question that would not be valid once
# converted is left as it is and reported, as are answers to a point question that are not a location,
# a Point without a valid position included.
# Only the conversion attributes are written to the question, so its description stays as it is.
#
# Deploy the multipoint question's Point handling before running this, for surveys opened before
# the run and submitted after it. The report holds counts only: answer coordinates are personal data.
#
#     rake single_use:migrate_point_questions_to_multipoint                     # dry run, all tenants
#     rake 'single_use:migrate_point_questions_to_multipoint[execute]'          # migrate, all tenants
#     rake 'single_use:migrate_point_questions_to_multipoint[execute,foo.com]'  # migrate, one tenant
namespace :single_use do
  desc "Turn point questions into multipoint questions limited to one location. Dry run unless passed 'execute'."
  task :migrate_point_questions_to_multipoint, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run(
      'migrate_point_questions_to_multipoint',
      args: args,
      description: 'turning point questions into multipoint questions limited to one location',
      # Every tenant, finalized or not: the point type is about to be removed.
      tenants: Tenant.not_deleted,
      summary: method(:rake_20261209_print_totals)
    ) do |tenant, script|
      fields = CustomField.where(resource_type: 'CustomForm', input_type: %w[point multipoint])
      fields_to_migrate = fields.where(input_type: 'point')
        .or(fields.where(id: rake_20261209_point_answers.where(custom_field: fields).select(:custom_field_id)))

      CustomForm.where(id: fields_to_migrate.select(:resource_id)).find_each do |form|
        rake_20261209_migrate_form(tenant, form, script)
      rescue StandardError => e
        script.reporter.add_error("#{e.class}: #{e.message}", context: { tenant: tenant.host, custom_form_id: form.id })
      end
    end
  end
end

def rake_20261209_migrate_form(tenant, form, script)
  fields = CustomField.where(resource: form, input_type: %w[point multipoint]).order(:ordering).to_a
  points = fields.select { |field| field.input_type == 'point' }
  points.each { |field| field.assign_attributes(rake_20261209_multipoint_attributes) }

  # Checked in the dry run too, so that a form the run would refuse shows up before it.
  invalid = points.reject(&:valid?)
  if invalid.any?
    invalid.each do |field|
      context = { tenant: tenant.host, custom_form_id: form.id, custom_field_id: field.id }
      script.reporter.add_error("not converted, form left as it is: #{field.errors.full_messages.to_sentence}", context: context)
    end
    return
  end

  changes = []
  errors = []
  ActiveRecord::Base.transaction do
    fields.each do |field|
      change = rake_20261209_migrate_field(tenant, field, points.include?(field), script, errors)
      changes << change if change
    end
    # Not fields_updated!: saving the form would also run its print text sanitizers and validations.
    form.update_columns(fields_last_updated_at: Time.current, updated_at: Time.current) if script.execute? && points.any?
  end
  # Reported once committed, so that a form whose transaction was rolled back is neither counted
  # nor reported for work it did not keep: only the error that rolled it back shows.
  changes.each { |old_value, context| script.reporter.add_change(old_value, 'multipoint', context: context) }
  errors.each { |message, context| script.reporter.add_error(message, context: context) }
end

# Returns the change to report, or nil when the field has nothing to migrate. Adds the errors to report to `errors`.
def rake_20261209_migrate_field(tenant, field, converted, script, errors)
  answers = rake_20261209_point_answers.where(custom_field: field)
  context = {
    tenant: tenant.host, custom_form_id: field.resource_id, custom_field_id: field.id,
    answers: answers.count,
    drafts: answers.where(answerable_type: 'Idea', answerable_id: Idea.where(publication_status: 'draft').select(:id)).count
  }
  return if !converted && context[:answers].zero?

  if converted
    locations = rake_20261209_point_answers.or(CustomFieldAnswer.where("value ->> 'type' = 'MultiPoint'"))
      .where(custom_field: field)
    others = CustomFieldAnswer.where(custom_field: field).where.not(id: locations.select(:id)).count
    errors << ["#{others} answers are not a location", context] if others.positive?
  end

  if script.execute?
    # update_columns: saving would also run the description sanitizer and rewrite the manager's text.
    field.update_columns(rake_20261209_multipoint_attributes.merge('updated_at' => Time.current)) if converted
    rake_20261209_rewrite_answers(answers)
  end
  [converted ? 'point' : 'multipoint', context]
end

# The multipoint question that behaves like a point question: one location, a new click moves it.
def rake_20261209_multipoint_attributes
  {
    'input_type' => 'multipoint',
    'select_count_enabled' => true,
    'maximum_select_count' => 1,
    'minimum_select_count' => nil
  }
end

def rake_20261209_rewrite_answers(answers)
  answers.update_all(<<~SQL.squish)
    value = jsonb_build_object('type', 'MultiPoint', 'coordinates', jsonb_build_array(value -> 'coordinates')),
    updated_at = now()
  SQL
end

# The Points that hold a GeoJSON position (longitude, latitude and an optional altitude), the only
# ones that make a valid MultiPoint, as in InputTypeStrategy::Multipoint#normalize_value.
# CASE rather than AND: Postgres does not promise to check that coordinates is an array first.
def rake_20261209_point_answers
  CustomFieldAnswer.where(<<~SQL.squish)
    value ->> 'type' = 'Point'
    AND CASE WHEN jsonb_typeof(value -> 'coordinates') = 'array'
      THEN jsonb_array_length(value -> 'coordinates') BETWEEN 2 AND 3
        AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(custom_field_answers.value -> 'coordinates') AS position(coordinate)
          WHERE jsonb_typeof(position.coordinate) <> 'number'
        )
      ELSE false
    END
  SQL
end

# rubocop:disable Rails/Output -- run by hand at a terminal, like TenantScript itself.
def rake_20261209_print_totals(script)
  changes = script.reporter.changes
  puts "   Questions converted: #{changes.count { |change| change[:old_value] == 'point' }}"
  puts "   Answers rewritten: #{changes.sum { |change| change[:context][:answers] }}, " \
       "of which drafts: #{changes.sum { |change| change[:context][:drafts] }}"
end
# rubocop:enable Rails/Output
