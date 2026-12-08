# frozen_string_literal: true

# The rules shared by every kind of participant tracking: when a participation
# may be tracked, and which exports may include what was recorded. Each kind
# (see ParticipationLocationService and ParticipationDeviceService) also needs
# its own feature and project setting to be on.
class ParticipationTrackingService
  class << self
    def track?(trackable)
      posted_by_participant?(trackable) && !trackable.try(:anonymous?) && !anonymous_survey?(trackable)
    end

    # The tracking associations worth preloading for an export of the
    # project: only those whose columns the export can include.
    def export_includes(project)
      [
        (:participation_location if ParticipationLocationService.exported_for?(project)),
        (:participation_device if ParticipationDeviceService.exported_for?(project))
      ].compact
    end

    # What we record is private data, so exports only include it where the
    # platform allows private attributes in exports.
    def private_attributes_in_export?
      AppConfiguration.instance.settings.dig('core', 'private_attributes_in_export') != false
    end

    private

    # The request is only the participant's own when they post themselves: not
    # when a moderator posts on someone's behalf (e.g. typing up paper
    # submissions) or a tool such as the MCP server creates it. Outside a web
    # request (jobs, imports) there is no participant request at all, even
    # when both the author and the request user are nil.
    def posted_by_participant?(trackable)
      !!Current.web_request && Current.activity_channel.nil? && participant_id(trackable) == Current.request_user_id
    end

    def participant_id(trackable)
      trackable.respond_to?(:author_id) ? trackable.author_id : trackable.user_id
    end

    # Surveys that don't collect all user data make every response anonymous
    # when it is submitted, after the draft was created.
    def anonymous_survey?(trackable)
      phase = trackable.try(:creation_phase) || trackable.try(:phase)
      phase.present? && !phase.pmethod.identifies_author?
    end
  end
end
