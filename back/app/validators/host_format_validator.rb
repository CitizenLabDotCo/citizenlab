# frozen_string_literal: true

# Accepts only lowercase domain names with at least two labels, and `localhost`.
#
# The host of a tenant becomes the name of its database schema. Do not permit more characters
# without a check of each place that puts the schema name in SQL.
class HostFormatValidator < ActiveModel::EachValidator
  LABEL = /[a-z0-9]([a-z0-9-]*[a-z0-9])?/
  FORMAT = /\A#{LABEL}(\.#{LABEL})+\z/

  def validate_each(record, attribute, value)
    return if value.blank? || value == 'localhost' || FORMAT.match?(value)

    record.errors.add(attribute, :invalid_format, message: 'The chosen host does not have a valid format')
  end
end
