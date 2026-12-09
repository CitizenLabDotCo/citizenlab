# frozen_string_literal: true

# Filter count facets on staff data, such as an input's channel or assignee.
# Expects the including controller to define `ideas_without_filter`.
module StaffDataFacets
  extend ActiveSupport::Concern

  private

  def staff_data_facets
    [*channel_facets, *likely_spam_facets, *ai_attribute_facets, *tag_source_facets, *new_comments_facets]
  end

  # Manage's "New comments": the comments posted since a time. Comments are
  # public, so anyone may count them.
  def new_comments_facets
    since = params[:commented_after]
    since.present? ? [[Facets::NewComments.new(since), :commented_after]] : []
  end

  # Per tag, the inputs a person tagged and the ones AI tagged, for the tag
  # list and the Tags and Auto tags filters.
  def tag_source_facets
    taggings = policy_scope(IdeasInputTopic)
    topics = policy_scope(InputTopic)
    [
      [Facets::IdeaInputTopic.new(key: 'input_topic_id_by_people', topics:, taggings: taggings.by_people), :input_topics_by_people],
      [Facets::IdeaInputTopic.new(key: 'input_topic_id_by_ai', topics:, taggings: taggings.auto), :input_topics_by_ai]
    ].select { |_facet, filter| moderates_ideas_without_filter?(filter) }
  end

  def ai_attribute_facets
    [
      [Facets::Column.new(:sentiment), :sentiments],
      [Facets::Column.new(:language), :languages],
      [Facets::Column.new(:controversial), :controversial]
    ].select { |_facet, filter| moderates_ideas_without_filter?(filter) }
  end

  def channel_facets
    moderates_ideas_without_filter?(:channels) ? [[Facets::Column.new(:channel), :channels]] : []
  end

  def likely_spam_facets
    moderates_ideas_without_filter?(:likely_spam) ? [[Facets::LikelySpam.new, :likely_spam]] : []
  end

  # Staff data is only counted for a user who moderates every idea the facet is
  # counted on: the ideas without its filter.
  def moderates_ideas_without_filter?(filter_path)
    return false if !current_user
    return true if current_user.admin?

    role_service = UserRoleService.new
    return false if !role_service.moderates_something?(current_user)

    counted_ideas = ideas_without_filter(filter_path)
    unmoderated_ideas = counted_ideas.where.not(project: role_service.moderatable_projects(current_user))
    unmoderated_ideas.none?
  end
end
