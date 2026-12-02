# frozen_string_literal: true

# A message from another channel waiting for a manager to turn it into
# inputs: an email, a WhatsApp message, a voicemail transcript. AI reads it
# first. For a single message to a survey, it matches the message to the
# survey's questions; otherwise (a group chat, or any message to an ideation
# phase) it proposes the separate contributions in it.
#
# The raw text can hold personal data. Only the project's managers see it, it
# is wiped with what AI read from it once the item is approved or rejected,
# and the database deletes the item with its phase.
class InputReviewItem < ApplicationRecord
  CHANNELS = (Idea::CHANNELS - %w[online spreadsheet]).freeze
  KINDS = %w[structured group_chat].freeze
  STATUSES = %w[pending approved rejected].freeze
  AI_STATUSES = %w[pending in_progress succeeded failed].freeze
  REJECT_REASONS = %w[spam duplicate off_topic unclear other].freeze
  PARTICIPATION_METHODS = %w[native_survey ideation].freeze

  belongs_to :phase
  has_one :project, through: :phase

  validates :channel, inclusion: { in: CHANNELS }
  validates :kind, inclusion: { in: KINDS }
  validates :status, inclusion: { in: STATUSES }
  validates :ai_status, inclusion: { in: AI_STATUSES }
  validates :raw_text, presence: true, if: :pending?
  validates :reject_reason, inclusion: { in: REJECT_REASONS }, if: :rejected?
  validates :received_at, presence: true
  validate :phase_takes_review_items

  before_validation :mask_from_label

  scope :pending_first, -> { order(Arel.sql("status = 'pending' DESC"), received_at: :desc, id: :asc) }

  def pending? = status == 'pending'
  def approved? = status == 'approved'
  def rejected? = status == 'rejected'
  def group_chat? = kind == 'group_chat'

  # Whether AI matches the message to the survey's questions, rather than
  # proposing contributions.
  def matches_answers?
    !group_chat? && phase&.participation_method == 'native_survey'
  end

  private

  def phase_takes_review_items
    return if phase.nil? || PARTICIPATION_METHODS.include?(phase.participation_method)

    errors.add(:phase, :inclusion)
  end

  # Managers often paste a phone number or an email address as the sender.
  # Only enough of it is kept to tell senders apart.
  def mask_from_label
    return if from_label.blank?

    self.from_label = from_label
      .gsub(/([[:alnum:]])[[:alnum:]._%+-]*@/) { "#{Regexp.last_match(1)}••••@" }
      .gsub(/\+?\d[\d \-()]{6,}\d/) { |number| "#{number.first(4)}••••#{number.gsub(/\D/, '').last(4)}" }
      .strip
  end
end
