# frozen_string_literal: true

class IdeasFinder < ApplicationFinder
  # The input's date: when it was published or, for an input still in
  # prescreening, when it was submitted.
  INPUT_DATE = 'COALESCE(ideas.published_at, ideas.submitted_at)'

  # The counts are integer columns, so a bound beyond their range is clamped
  # to it; the database would refuse it otherwise.
  INTEGER_RANGE = (-(2**31))..((2**31) - 1)

  # survey_responses lets a caller list survey responses (see #moderated_survey_phase).
  # It is an option, not a request param, so only callers that offer it opt in.
  def initialize(params, scope: nil, includes: [], current_user: nil, survey_responses: false)
    scope ||= _base_scope
    @survey_phase = moderated_survey_phase(params, current_user) if survey_responses

    listed = scope.publicly_visible.with_content
    listed = listed.or(scope.submitted_or_published.where(creation_phase: @survey_phase)) if @survey_phase

    super(
      params,
      scope: listed,
      includes: includes,
      current_user: current_user
    )
  end

  private

  # Survey responses are private and have no title or body, so they are left
  # out of the list. The exception is a caller that opts in and asks for the
  # non-transitive inputs of a survey phase, for someone who moderates its project.
  def moderated_survey_phase(params, current_user)
    return if !current_user || params[:phase].blank? || params[:transitive].nil?
    return if Utils.to_bool(params[:transitive])

    phase = Phase.find_by(id: params[:phase])
    return if !phase&.pmethod&.supports_survey_form?

    phase if UserRoleService.new.can_moderate_project?(phase.project, current_user)
  end

  def ideas_condition(ids)
    where(id: ids)
  end

  def transitive_condition(transitive)
    return records if transitive.nil?

    transitive = Utils.to_bool(transitive)
    records.transitive(transitive)
  end

  def projects_condition(project_ids)
    where(project_id: project_ids)
  end

  def project_condition(project_id)
    where(project_id: project_id)
  end

  def basket_id_condition(basket_id)
    records.joins(:baskets).where('baskets.id': basket_id)
  end

  # Default filter includes ideas with child topics
  def input_topics_condition(input_topics)
    return if input_topics.blank?

    @records.includes(:input_topics)
    scope(:with_some_input_topics_and_children, input_topics)
  end
  alias input_topic_condition input_topics_condition

  # Exact filter only matches the specified topics, not their children
  def input_topics_exact_condition(input_topics)
    return if input_topics.blank?

    @records.includes(:input_topics)
    scope(:with_some_input_topics, input_topics)
  end

  def phase_condition(phase)
    return if phase.blank?

    where(id: Idea.in_phase(phase).select(:id))
  end

  # Common ground statements in the given agreement buckets, read from the results of the
  # `phase` param. Lists nothing without a common ground phase to read them from.
  def agreements_condition(agreements)
    return if agreements.blank?

    phase = Phase.find_by(id: params[:phase])
    return records.none unless phase&.participation_method == ParticipationMethod::CommonGround.method_str

    exclude = StatisticsRoleExclusion.new.exclude_admins_and_moderators?
    service = CommonGround::ResultsService.new(phase, exclude_admins_and_moderators: exclude)
    where(id: service.idea_ids_with_agreement(agreements))
  end

  def idea_status_condition(idea_status)
    where(idea_status_id: idea_status)
  end

  # Only moderators may see an input's channel, so only their inputs are filtered on it.
  def channels_condition(channels)
    return if channels.blank?

    moderatable_records.where(channel: channels)
  end

  # Spam signals are staff data, so only a moderator's inputs are filtered on them.
  def likely_spam_condition(likely_spam)
    return if !Utils.to_bool(likely_spam)

    moderatable_records.where(id: IdeaSpamCheck.likely_spam.select(:idea_id))
  end

  # keys_by_field maps a question id to the option keys picked for it. Keeps the
  # ideas that gave one of the picked answers to every question, skipping the
  # questions the user may not see or whose answers are not public.
  def custom_field_answers_condition(keys_by_field)
    return if keys_by_field.blank?

    fields = CustomField.where(id: keys_by_field.keys)
      .select { |field| Pundit.policy!(current_user, field).show? && field.can_show_as_filter? }
    fields.reduce(records) do |ideas, field|
      AnswerableFilter.new(field, ideas).one_of(Array(keys_by_field[field.id]))
    end
  end

  def project_publication_status_condition(project_publication_status)
    scope(:with_project_publication_status, project_publication_status) if project_publication_status.present?
  end

  # A subquery, because the scope joins idea_statuses: referencing it here
  # would turn the index's includes into one huge eager-load join.
  def feedback_needed_condition(feedback_needed)
    where(id: Idea.feedback_needed) if feedback_needed
  end

  # The inputs that arrived since this time, such as the new ones of the week.
  def published_after_condition(time)
    since = time_range(time, nil)&.begin
    where("#{INPUT_DATE} >= ?", since) if since
  end

  # The inputs with a published comment posted since this time.
  def commented_after_condition(time)
    since = time_range(time, nil)&.begin
    where(id: Comment.published.where(created_at: since..).select(:idea_id)) if since
  end

  # The range filters below reuse the param names of the AI analysis filters
  # (Analysis::InputsFinder), but not its rounding: that one widens every
  # bound to whole days, while here only a date (YYYY-MM-DD) covers its whole
  # day and a time is used as is. They also filter on the input's date
  # (INPUT_DATE) rather than on published_at alone.
  def published_at_from_condition(from)
    from = time_range(from, nil)&.begin
    where("#{INPUT_DATE} >= ?", from) if from
  end

  # A date's range ends at the start of the next day, so the end is exclusive.
  def published_at_to_condition(to)
    to = time_range(nil, to)&.end
    where("#{INPUT_DATE} < ?", to) if to
  end

  def reactions_from_condition(count)
    count_at_least('ideas.likes_count + ideas.dislikes_count', count)
  end

  def reactions_to_condition(count)
    count_at_most('ideas.likes_count + ideas.dislikes_count', count)
  end

  def comments_from_condition(count)
    count_at_least('ideas.comments_count', count)
  end

  def comments_to_condition(count)
    count_at_most('ideas.comments_count', count)
  end

  def official_feedback_condition(official_feedback)
    where('ideas.official_feedbacks_count > 0') if Utils.to_bool(official_feedback)
  end

  # A survey response has nothing to search but its answers.
  def search_condition(search)
    searches_answers = _search_restricted? || @survey_phase
    searches_answers ? scope(:search_by_all, search) : scope(:restricted_search, search)
  end

  def filter_trending_condition(filter_trending)
    filter_trending && TrendingIdeaService.new.filter_trending(@records)
  end

  def author_condition(author)
    @records.includes(:author)
    where(author_id: author)
  end

  def added_by_participants_condition(value)
    return unless value.in?([true, 'true', '1', 1])
    return records.none unless current_user&.active?

    StatisticsRoleExclusion.new.exclude_admin_and_moderator_records(moderatable_records, :author_id)
  end

  def publication_status_condition(publication_status)
    publication_status ? where(publication_status: publication_status) : where(publication_status: 'published')
  end

  def bounding_box_condition(bounding_box)
    scope(:with_bounding_box, bounding_box) if bounding_box.present?
  end

  def group_condition(group_id)
    group = Group.find(group_id)
    records.joins(:author).where(author: group.members)
  end

  def _search_restricted?
    UserDisplayNameService.new(AppConfiguration.instance, current_user).restricted?
  end

  def location_required_condition(location_required)
    return unless location_required

    @records.where.not(location_point: nil)
  end

  def moderatable_records
    current_user ? where(project: user_role_service.moderatable_projects(current_user)) : records.none
  end

  def filter_can_moderate_condition(can_moderate)
    moderatable_records if can_moderate
  end

  def user_role_service
    @user_role_service ||= UserRoleService.new
  end

  # A value that can't be read as a time, such as an array or a hash from a
  # hand-made URL, sets no bound.
  def time_range(from, to)
    from = nil unless from.is_a?(String)
    to = nil unless to.is_a?(String)
    return if from.blank? && to.blank?

    TimeBoundaries.parse_range(from.presence, to.presence)
  rescue ArgumentError, RangeError
    nil
  end

  def count_at_least(sql, count)
    count = count_bound(count)
    where("#{sql} >= ?", count) if count
  end

  def count_at_most(sql, count)
    count = count_bound(count)
    where("#{sql} <= ?", count) if count
  end

  # A value that is not a whole number sets no bound.
  def count_bound(count)
    return unless count.is_a?(String) || count.is_a?(Integer)

    Integer(count.to_s, 10, exception: false)&.clamp(INTEGER_RANGE)
  end
end

IdeasFinder.include(IdeaAssignment::Extensions::IdeasFinder)
IdeasFinder.include(BulkImportIdeas::Extensions::IdeasFinder)
IdeasFinder.include(FlagInappropriateContent::Extensions::IdeasFinder)
IdeasFinder.include(Analysis::Extensions::IdeasFinder)
