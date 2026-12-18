# frozen_string_literal: true

# == Schema Information
#
# Table name: idea_sources
#
#  id              :uuid             not null, primary key
#  idea_id         :uuid             not null
#  entry_point     :string           not null
#  referrer_domain :string
#  created_at      :datetime         not null
#  updated_at      :datetime         not null
#
# Indexes
#
#  index_idea_sources_on_idea_id  (idea_id) UNIQUE
#
# Foreign Keys
#
#  fk_rails_...  (idea_id => ideas.id) ON DELETE => cascade
#
class IdeaSource < ApplicationRecord
  # How the survey was opened: through one of the monitor's own invitations, from a widget on
  # another website ('embedded_widget'), from another page of the platform, or by a visit that
  # started on the survey itself ('direct_link'). 'unknown' means the front end sent no usable value.
  ENTRY_POINTS = %w[
    popup_homepage popup_custom_page popup_project_custom_page popup_after_event popup_after_vote popup_preview
    content_builder_widget_homepage content_builder_widget_custom_page content_builder_widget_project_custom_page
    embedded_widget platform direct_link unknown
  ].freeze

  # A host name only: a full address can hold a path or a query with personal data.
  REFERRER_DOMAIN_MAX_LENGTH = 253
  REFERRER_DOMAIN_FORMAT = /\A[a-z0-9]([a-z0-9.-]*[a-z0-9])?\z/

  belongs_to :idea

  # The domain comes from the visitor's browser, so one that does not fit is dropped
  # instead of failing the response it comes with.
  before_validation :normalize_referrer_domain

  validates :idea, uniqueness: true
  validates :entry_point, inclusion: { in: ENTRY_POINTS }

  # The attributes come from the visitor's browser, and nothing in them may cost the
  # response they describe: a row that cannot be saved is reported instead of raised.
  def self.record(idea, attributes)
    attributes = attributes.to_h.symbolize_keys.slice(:entry_point, :referrer_domain)
    attributes[:entry_point] = 'unknown' if ENTRY_POINTS.exclude?(attributes[:entry_point])

    # A savepoint, so that a failed insert leaves the transaction of the response usable.
    transaction(requires_new: true) { create!(idea: idea, **attributes) }
  rescue StandardError => e
    ErrorReporter.report(e)
    nil
  end

  private

  def normalize_referrer_domain
    domain = referrer_domain.to_s.strip.downcase
    fits = domain.length <= REFERRER_DOMAIN_MAX_LENGTH && domain.match?(REFERRER_DOMAIN_FORMAT)

    self.referrer_domain = fits ? domain : nil
  end
end
