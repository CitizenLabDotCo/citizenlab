# frozen_string_literal: true

# == Schema Information
#
# Table name: ideas_input_topics
#
#  id                  :uuid             not null, primary key
#  idea_id             :uuid             not null
#  input_topic_id      :uuid             not null
#  created_at          :datetime         not null
#  updated_at          :datetime         not null
#  auto_tagging_method :string
#  source              :string           default("manager"), not null
#
# Indexes
#
#  index_ideas_input_topics_on_idea_id                     (idea_id)
#  index_ideas_input_topics_on_idea_id_and_input_topic_id  (idea_id,input_topic_id) UNIQUE
#  index_ideas_input_topics_on_input_topic_id              (input_topic_id)
#
# Foreign Keys
#
#  fk_rails_...  (idea_id => ideas.id)
#  fk_rails_...  (input_topic_id => input_topics.id)
#
# `source`: who set the tagging. The resident posting the input, a manager,
# or AI, with the method in `auto_tagging_method`. Residents only see the tags
# a person set.
class IdeasInputTopic < ApplicationRecord
  SOURCES = %w[resident manager ai].freeze

  belongs_to :idea
  belongs_to :input_topic

  validates :input_topic_id, uniqueness: { scope: :idea_id }
  validates :source, inclusion: { in: SOURCES }

  # A tagging with an auto-tagging method was made by AI. A new tagging made
  # through its input's form takes the source the form set (Idea#tagging_source).
  before_validation :set_source, on: :create
  before_validation -> { self.source = 'ai' }, if: -> { auto_tagging_method.present? }

  scope :auto, -> { where(source: 'ai') }
  scope :by_people, -> { where.not(source: 'ai') }

  def auto?
    source == 'ai'
  end

  # Also when a tagging moves to another tag, as when tags are merged.
  after_save :enfore_clean_topic_hierarchy, if: :saved_change_to_input_topic_id?

  private

  def set_source
    self.source = idea.tagging_source if idea&.tagging_source
  end

  def enfore_clean_topic_hierarchy
    remove_parent_if_child_added
    remove_self_if_parent_of_existing_child_added
  end

  # When assigning an idea to a subtopic, remove the assignment to the parent topic
  def remove_parent_if_child_added
    parent_topic_id = input_topic.parent_id
    return if parent_topic_id.blank?

    IdeasInputTopic.where(idea_id: idea_id, input_topic_id: parent_topic_id).destroy_all
  end

  def remove_self_if_parent_of_existing_child_added
    child_topic_ids = input_topic.children.ids
    return if child_topic_ids.empty?

    if IdeasInputTopic.exists?(idea_id: idea_id, input_topic_id: child_topic_ids)
      delete
    end
  end
end
