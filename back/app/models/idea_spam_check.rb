# frozen_string_literal: true

# Whether an input looks like spam, and why. A manager who marks the input as
# not spam dismisses its current reasons: it is only flagged again for a
# reason it did not show before. See LikelySpam::Signals for the reasons.
class IdeaSpamCheck < ApplicationRecord
  REASONS = %w[duplicate burst gibberish links].freeze

  belongs_to :idea

  validate :reasons_are_known

  scope :likely_spam, -> { where.not('idea_spam_checks.reasons <@ idea_spam_checks.dismissed_reasons') }

  # Keeps the reasons already dismissed, so a later check that drops and then
  # finds the same reason again does not flag the input again.
  def self.dismiss_all
    update_all('dismissed_reasons = ARRAY(SELECT DISTINCT unnest(dismissed_reasons || reasons))')
  end

  def active_reasons
    reasons - dismissed_reasons
  end

  def likely_spam?
    active_reasons.any?
  end

  private

  def reasons_are_known
    errors.add(:reasons, :inclusion) if (reasons - REASONS).any?
    errors.add(:dismissed_reasons, :inclusion) if (dismissed_reasons - REASONS).any?
  end
end
