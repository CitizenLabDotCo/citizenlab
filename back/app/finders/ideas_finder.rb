# frozen_string_literal: true

class IdeasFinder < ApplicationFinder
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
    scope(:with_some_input_topics_and_children, input_topics, visible_input_topics, visible_taggings)
  end
  alias input_topic_condition input_topics_condition

  # Exact filter only matches the specified topics, not their children
  def input_topics_exact_condition(input_topics)
    return if input_topics.blank?

    @records.includes(:input_topics)
    scope(:with_some_input_topics, visible_input_topics.where(id: input_topics), visible_taggings)
  end

  # The inputs without any tag the user may see.
  def without_input_topics_condition(value)
    return if !Utils.to_bool(value)

    where.not(id: visible_taggings.where(input_topic: visible_input_topics).select(:idea_id))
  end

  # Filtering on an internal tag would give away which ideas have it.
  def visible_input_topics
    InputTopicPolicy::Scope.new(current_user, InputTopic).resolve
  end

  # The inputs with one of these tags, or one of their subtags, set by a
  # resident or a manager.
  def input_topics_by_people_condition(input_topics)
    return if input_topics.blank?

    scope(:with_some_input_topics_and_children, input_topics, visible_input_topics, visible_taggings.by_people)
  end

  # The inputs with one of these tags, or one of their subtags, set by AI.
  def input_topics_by_ai_condition(input_topics)
    return if input_topics.blank?

    scope(:with_some_input_topics_and_children, input_topics, visible_input_topics, visible_taggings.auto)
  end

  # Nor on an auto tag, which only moderators see.
  def visible_taggings
    IdeasInputTopicPolicy::Scope.new(current_user, IdeasInputTopic).resolve
  end

  def phase_condition(phase)
    return if phase.blank?

    # The scope decides on the bin; this only picks the phase.
    where(id: Idea.with_deleted.in_phase(phase).select(:id))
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

  # What Auto-tag found out about an input is staff data, like its channel.
  def sentiments_condition(sentiments)
    return if sentiments.blank?

    moderatable_records.where(sentiment: sentiments)
  end

  def languages_condition(languages)
    return if languages.blank?

    moderatable_records.where(language: languages)
  end

  def controversial_condition(controversial)
    return if !Utils.to_bool(controversial)

    moderatable_records.where(controversial: true)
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

  # The inputs published since this time, such as the new ones of the week.
  def published_after_condition(time)
    return if time.blank?

    where(ideas: { published_at: Time.zone.parse(time.to_s).. })
  end

  # The inputs with a published comment posted since this time.
  def commented_after_condition(time)
    return if time.blank?

    where(id: Comment.published.where(created_at: Time.zone.parse(time.to_s)..).select(:idea_id))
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
end

IdeasFinder.include(IdeaAssignment::Extensions::IdeasFinder)
IdeasFinder.include(BulkImportIdeas::Extensions::IdeasFinder)
IdeasFinder.include(FlagInappropriateContent::Extensions::IdeasFinder)
