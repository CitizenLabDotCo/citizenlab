# frozen_string_literal: true

# == Schema Information
#
# Table name: project_images
#
#  id                :uuid             not null, primary key
#  project_id        :uuid
#  image             :string
#  ordering          :integer
#  created_at        :datetime         not null
#  updated_at        :datetime         not null
#  alt_text_multiloc :jsonb
#
# Indexes
#
#  index_project_images_on_project_id  (project_id) UNIQUE
#
# Foreign Keys
#
#  fk_rails_...  (project_id => projects.id)
#
class ProjectImage < ApplicationRecord
  attr_accessor :skip_image_presence

  include PlainTextMultiloc
  include SingleImagePerOwner

  mount_base64_uploader :image, ProjectImageUploader
  belongs_to :project
  replaces_other_images_of :project

  # Alt text is read out by a screen reader and rendered into an `alt` attribute, so markup in it is
  # never wanted - it is inert there, but it is also nonsense to hear.
  plain_text_multiloc :alt_text_multiloc

  validates :project, presence: true
  validates :image, presence: true, unless: :skip_image_presence
  validates :ordering, numericality: { only_integer: true }, allow_nil: true
end
