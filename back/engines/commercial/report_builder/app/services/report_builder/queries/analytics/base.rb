class ReportBuilder::Queries::Analytics::Base < ReportBuilder::Queries::Base
  RESOLUTION_TO_INTERVAL = {
    'month' => 'month',
    'week' => 'week',
    'day' => 'date'
  }.freeze

  # The most rows a query returns.
  MAX_ROWS = 1000

  def run_query(**props)
    json_query = query(**props)
    results, errors, _paginations = Analytics::MultipleQueries
      .new(exclude_admins_and_moderators: props.fetch(:exclude_admins_and_moderators, false))
      .run(json_query)
    if errors.present?
      raise "Error processing Analytics query: #{errors.to_json}"
    end

    results
  end

  protected

  def query(**_props)
    raise NotImplementedError
  end

  private

  def date_filter(dimension, start_at, end_at)
    return {} if start_at.blank? && end_at.blank?

    {
      "#{dimension}.date" => {
        from: start_at&.to_s.presence,
        to: end_at&.to_s.presence
      }.compact.presence
    }.compact
  end

  def project_filter(project_id_column, project_id)
    { project_id_column => project_id.presence }.compact
  end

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
  # it names (e.g. 'dimension_date_created.month'). A key must not be a column name
  # of the fact model: pluck casts a value by its name.
  def pluck_rows(relation, columns)
    keys = columns.keys
    selects = columns.map do |key, expression|
      expression ? Arel.sql("#{expression} AS #{relation.connection.quote_column_name(key)}") : key
    end
    relation.limit(MAX_ROWS).pluck(*selects).map { |values| keys.zip(Array.wrap(values)).to_h }
  end

  # A row whose dimension has no match is left out. Naming the dimension in a
  # condition is also what lets SQL expressions refer to it by its association name.
  def with_dimensions(relation, *dimensions)
    dimensions.reduce(relation) do |result, dimension|
      primary_key = relation.reflect_on_association(dimension).options.fetch(:primary_key, 'id')
      result.left_joins(dimension).where.not(dimension => { primary_key => nil })
    end
  end

  # Rows of users with an admin or moderator role are left out; rows without a
  # known user (e.g. anonymous ones) are kept. StatisticsRoleExclusion gives the
  # same result for valid data, but reads the users table instead of the analytics
  # user dimension, so it would change the SQL these queries have always run.
  def without_admins_and_moderators(relation, exclude)
    return relation unless exclude

    relation.left_joins(:dimension_user).where(dimension_user: { role: ['citizen', nil] })
  end

  # A condition on the date of a date dimension. A date that Date.parse rejects
  # raises. The condition gets the value as given, not as parsed, so a word that
  # Date.parse accepts, such as 'Monday', matches nothing.
  def date_condition(dimension, start_at, end_at)
    from = start_at&.to_s.presence
    to = end_at&.to_s.presence
    return {} unless from || to

    [from, to].compact.each { |date| check_date!(date) }
    { dimension => { date: from..to } }
  end

  # A condition on the project dimension, for one project id or a list of them.
  # A blank id in a list matches rows without a project.
  def project_condition(project_id)
    return {} if project_id.blank?

    ids = project_id.is_a?(Array) ? project_id.map(&:presence) : project_id
    { dimension_project: { id: ids } }
  end

  def check_date!(date)
    Date.parse(date)
  rescue Date::Error
    raise "Invalid date: #{date}"
  end
end
