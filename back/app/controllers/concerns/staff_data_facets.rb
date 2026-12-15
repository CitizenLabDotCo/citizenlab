# frozen_string_literal: true

# Filter count facets on staff data, such as an input's channel or assignee.
# Expects the including controller to define `ideas_without_filter`.
module StaffDataFacets
  extend ActiveSupport::Concern

  private

  def staff_data_facets
    [*channel_facets, *likely_spam_facets, *new_comments_facets]
  end

  # Manage's "New comments": the comments posted since a time. Comments are
  # public, so anyone may count them.
  def new_comments_facets
    since = commented_after_time
    since ? [[Facets::NewComments.new(since), :commented_after]] : []
  end

  # Read as IdeasFinder reads it: a value that is not a time, such as an
  # array from a hand-made URL, counts nothing.
  def commented_after_time
    since = params[:commented_after]
    return unless since.is_a?(String) && since.present?

    TimeBoundaries.parse_range(since, nil).begin
  rescue ArgumentError, RangeError
    nil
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
    moderates_every_idea? { ideas_without_filter(filter_path) }
  end

  # Whether the user moderates every idea the block returns.
  def moderates_every_idea?
    return false if !current_user
    return true if current_user.admin?

    role_service = UserRoleService.new
    return false if !role_service.moderates_something?(current_user)

    unmoderated_ideas = yield.where.not(project: role_service.moderatable_projects(current_user))
    unmoderated_ideas.none?
  end
end
