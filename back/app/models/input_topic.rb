# frozen_string_literal: true

# == Schema Information
#
# Table name: input_topics
#
#  id                   :uuid             not null, primary key
#  project_id           :uuid             not null
#  title_multiloc       :jsonb            not null
#  description_multiloc :jsonb            not null
#  icon                 :string
#  created_at           :datetime         not null
#  updated_at           :datetime         not null
#  parent_id            :uuid
#  lft                  :integer
#  rgt                  :integer
#  depth                :integer          default(0)
#  children_count       :integer          default(0)
#  internal             :boolean          default(FALSE), not null
#
# Indexes
#
#  index_input_topics_on_parent_id   (parent_id)
#  index_input_topics_on_project_id  (project_id)
#  index_input_topics_on_rgt         (rgt)
#
# Foreign Keys
#
#  fk_rails_...  (project_id => projects.id)
#
class InputTopic < ApplicationRecord
  include PlainTextMultiloc
  extend OrderAsSpecified

  acts_as_nested_set scope: [:project_id], dependent: :destroy, counter_cache: :children_count

  belongs_to :project
  belongs_to :parent, class_name: 'InputTopic', optional: true, counter_cache: :children_count
  has_many :children, -> { order(:lft) }, class_name: 'InputTopic', foreign_key: :parent_id, dependent: :destroy, inverse_of: :parent

  has_many :ideas_input_topics, dependent: :destroy
  has_many :ideas, through: :ideas_input_topics

  # Rendered with `dangerouslySetInnerHTML` (`<T supportHtml>`), and the editor offers bold and
  # italic only, so the allowlist is narrower than the other description fields'.
  DESCRIPTION_SANITIZE_FEATURES = %i[decoration].freeze

  validates :title_multiloc, presence: true, multiloc: { presence: true }
  validates :description_multiloc, multiloc: { presence: false }
  validate :max_depth_validation
  validate :icon_only_for_root_topics
  # Only checked when the icon changes, so rows saved before this validation existed can still be
  # updated. The front end escapes the icon before rendering it, which covers those rows.
  validates :icon, emoji: true, allow_blank: true, if: :will_save_change_to_icon?

  plain_text_multiloc :title_multiloc
  before_validation :sanitize_description_multiloc, if: :description_multiloc

  # An internal tag is for the project's moderators only, and so are the
  # children of an internal tag, whatever their own setting.
  scope :publicly_visible, lambda {
    internal_parents = InputTopic.where(internal: true).select(:id)
    where(internal: false).where(parent_id: nil).or(where(internal: false).where.not(parent_id: internal_parents))
  }

  # counted_topics and counted_taggings: the tags and taggings that count, such
  # as the ones the user may see.
  scope :order_ideas_count, lambda { |ideas, direction: :asc, counted_topics: InputTopic.all, counted_taggings: IdeasInputTopic.all|
    topics_counts = Facets::IdeaInputTopic.new(topics: counted_topics, taggings: counted_taggings).counts(ideas)
    sorted_ids = ids.sort_by do |id|
      count = topics_counts[id] || 0
      direction == :desc ? -count : count
    end
    order_as_specified(id: sorted_ids)
  }

  # Returns "Parent > Child" format for subtopics
  def full_title_multiloc
    return title_multiloc if parent.blank?

    title_multiloc.to_h do |locale, title|
      parent_title = parent.title_multiloc[locale] || parent.title_multiloc.values.first
      [locale, "#{parent_title} > #{title}"]
    end
  end

  def publicly_visible?
    !internal && !parent&.internal
  end

  private

  def max_depth_validation
    return if parent.blank?

    errors.add(:parent_id, :too_deep) if parent.depth >= 1
  end

  def icon_only_for_root_topics
    return if icon.blank?

    errors.add(:icon, :not_allowed_for_subtopics) if depth.present? && depth >= 1
  end

  # No linkifying, unlike the other description fields: the editor cannot make links, so neither
  # does this.
  def sanitize_description_multiloc
    service = SanitizationService.new
    self.description_multiloc = service.sanitize_multiloc(description_multiloc, DESCRIPTION_SANITIZE_FEATURES)
    self.description_multiloc = service.remove_multiloc_empty_trailing_tags description_multiloc
  end
end
