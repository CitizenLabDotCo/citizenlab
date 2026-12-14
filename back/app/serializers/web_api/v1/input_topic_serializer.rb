# frozen_string_literal: true

class WebApi::V1::InputTopicSerializer < WebApi::V1::BaseSerializer
  attributes :title_multiloc, :description_multiloc, :icon, :internal,
    :full_title_multiloc, :depth, :lft, :rgt, :parent_icon

  attribute :parent_icon do |object|
    object.parent&.icon
  end

  attribute :children_count do |object, params|
    can_moderate?(object, params) ? object.children_count : visible_children(object, params).size
  end

  belongs_to :project
  belongs_to :parent, serializer: WebApi::V1::InputTopicSerializer, record_type: :input_topic
  has_many :children, serializer: WebApi::V1::InputTopicSerializer, record_type: :input_topic do |object, params|
    visible_children(object, params)
  end

  # Internal children are for the project's moderators only.
  def self.visible_children(topic, params)
    return topic.children if can_moderate?(topic, params)

    topic.children.reject(&:internal)
  end

  def self.can_moderate?(topic, params)
    user = current_user(params)
    !!user && UserRoleService.new.can_moderate_project?(topic.project, user)
  end
end
