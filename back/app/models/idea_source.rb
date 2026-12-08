# frozen_string_literal: true

# == Schema Information
#
# Table name: idea_sources
#
#  id              :uuid             not null, primary key
#  idea_id         :uuid             not null
#  entry_point     :string           not null
#  referrer_domain :string
#  utm_campaign    :string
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
  # How the survey was opened: through one of the monitor's own invitations, from another
  # page of the platform, or by a visit that started on the survey itself ('direct_link').
  # 'unknown' means the front end sent no usable value.
  ENTRY_POINTS = %w[popup_on_visit popup_after_action cta_widget platform direct_link unknown].freeze

  UTM_CAMPAIGN_MAX_LENGTH = 100
  UTM_CAMPAIGN_FORMAT = /\A[\p{L}\p{N}._-]+\z/
  # A host name only: a full address can hold a path or a query with personal data.
  REFERRER_DOMAIN_MAX_LENGTH = 253
  REFERRER_DOMAIN_FORMAT = /\A[a-z0-9]([a-z0-9.-]*[a-z0-9])?\z/

  belongs_to :idea

  # Both values come from the visitor's browser, so one that does not fit is dropped
  # instead of failing the response it comes with.
  before_validation :normalize_utm_campaign, :normalize_referrer_domain

  validates :idea, uniqueness: true
  validates :entry_point, inclusion: { in: ENTRY_POINTS }

  # The attributes come from the visitor's browser, and nothing in them may cost the
  # response they describe: a row that cannot be saved is reported instead of raised.
  def self.record(idea, attributes)
    attributes = attributes.to_h.symbolize_keys.slice(:entry_point, :referrer_domain, :utm_campaign)
    attributes[:entry_point] = 'unknown' if ENTRY_POINTS.exclude?(attributes[:entry_point])

    # A savepoint, so that a failed insert leaves the transaction of the response usable.
    transaction(requires_new: true) { create!(idea: idea, **attributes) }
  rescue StandardError => e
    ErrorReporter.report(e)
    nil
  end

  private

  def normalize_utm_campaign
    self.utm_campaign = normalize(utm_campaign, UTM_CAMPAIGN_FORMAT, UTM_CAMPAIGN_MAX_LENGTH)
  end

  def normalize_referrer_domain
    self.referrer_domain = normalize(referrer_domain, REFERRER_DOMAIN_FORMAT, REFERRER_DOMAIN_MAX_LENGTH)
  end

  def normalize(value, format, max_length)
    value = value.to_s.strip.downcase
    value if value.length <= max_length && value.match?(format)
  end
end
