# frozen_string_literal: true

# Filter count facets on staff data, such as an input's channel or assignee.
# Expects the including controller to define `ideas_without_filter`.
module StaffDataFacets
  extend ActiveSupport::Concern

  private

  def channel_facets
    moderates_ideas_without_filter?(:channels) ? [[Facets::Column.new(:channel), :channels]] : []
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
