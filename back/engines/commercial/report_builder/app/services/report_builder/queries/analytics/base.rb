class ReportBuilder::Queries::Analytics::Base < ReportBuilder::Queries::Base
  RESOLUTION_TO_INTERVAL = {
    'month' => 'month',
    'week' => 'week',
    'day' => 'date'
  }.freeze

  # The most rows a query returns.
  MAX_ROWS = 1000

  private

  def interval(resolution)
    RESOLUTION_TO_INTERVAL.fetch(resolution || 'month')
  end

  # The live endpoint authorizes a moderator on the project and phase ids in the
  # props. A query that does not filter on one of them refuses it, because it
  # would return data from outside that project or phase.
  def refuse_unfiltered_ids!(*ids)
    raise Pundit::NotAuthorizedError if ids.any?(&:present?)
  end

  # Plucks each SQL expression under its key, which is the name the front end reads,
  # and returns one hash per row. A key with no expression is plucked as the column
  # it names (e.g. 'dimension_date_created.month'). A key with an expression must not
  # be a column name of the fact model or of a joined dimension: pluck casts a value
  # by its name.
  def pluck_rows(relation, columns)
    keys = columns.keys
    selects = columns.map do |key, expression|
      expression ? Arel.sql("#{expression} AS #{relation.connection.quote_column_name(key)}") : key
    end
    # pluck returns a bare value, not a list, when there is one column.
    relation.limit(MAX_ROWS).pluck(*selects).map { |values| keys.zip(keys.one? ? [values] : values).to_h }
  end

  # A row whose dimension has no match is left out. The condition also makes Rails
  # name the joined table after the association, which SQL expressions rely on.
  def with_dimensions(relation, *dimensions)
    dimensions.reduce(relation) do |result, dimension|
      primary_key = relation.reflect_on_association(dimension).join_primary_key
      result.left_joins(dimension).where.not(dimension => { primary_key => nil })
    end
  end

  # Rows of users with an admin or moderator role are left out; rows without a
  # known user (e.g. anonymous ones) are kept. Not StatisticsRoleExclusion: that
  # gives the same result for valid data, but reads the users table, and these
  # queries read only the analytics views.
  def without_admins_and_moderators(relation, exclude)
    return relation unless exclude

    relation.left_joins(:dimension_user).where(dimension_user: { role: ['citizen', nil] })
  end

  # A condition on the date of a date dimension. A date that Date.parse rejects
  # raises. The condition gets the value as given, not as parsed, so a word that
  # Date.parse accepts, such as 'Monday', matches nothing.
  def date_condition(dimension, start_at, end_at)
    return {} if start_at.blank? && end_at.blank?

    from = start_at&.to_s.presence
    to = end_at&.to_s.presence

    [from, to].compact.each { |date| check_date!(date) }
    { dimension => { date: from..to } }
  end

  # A condition on a project id column, for one project id or a list of them.
  # An empty string in a list matches rows without a project.
  def project_condition(column, project_id)
    return {} if project_id.blank?
    raise "Invalid project id: #{project_id}" if Array.wrap(project_id).any? { |id| id.is_a?(Hash) || id.is_a?(Array) }

    ids = project_id.is_a?(Array) ? project_id.map { |id| id unless id == '' } : project_id
    { column => ids }
  end

  def check_date!(date)
    Date.parse(date)
  rescue ArgumentError
    raise "Invalid date: #{date}"
  end
end
