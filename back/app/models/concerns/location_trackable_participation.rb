# frozen_string_literal: true

module LocationTrackableParticipation
  extend ActiveSupport::Concern

  included do
    has_one :participation_location, as: :trackable, dependent: :destroy, inverse_of: :trackable
    after_create :track_participation_location
    # Where the phase allows it, participants can make an idea or comment
    # anonymous after posting it. The location could identify them. Deleted
    # comments stay to keep their thread, so they lose it the same way.
    after_update :forget_participation_location, if: -> { try(:made_anonymous?) || try(:marked_as_deleted?) }
  end

  # The value of one ParticipationLocation::EXPORT_COLUMNS attribute for
  # exports. Blank when the participant chose to post anonymously, since the
  # location could identify them, and for deleted comments, which may still
  # have one from before deleting removed it.
  def participation_location_for_export(attribute)
    return if try(:anonymous?) || try(:deleted?)

    participation_location&.export_value(attribute)
  end

  private

  def track_participation_location
    ParticipationLocationService.track(self, Current.location_headers)
  rescue StandardError => e
    # A tracking error should not prevent the creation of the participation.
    Rails.logger.error("Failed to track participation location: #{e.message}")
    ErrorReporter.report(e)
  end

  def forget_participation_location
    participation_location&.destroy!
  end
end
