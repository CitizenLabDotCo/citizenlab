# frozen_string_literal: true

# Adds a survey response that a manager types in from a paper form, a phone
# call or another offline channel. The response has no author, so the manager
# is not counted as a participant; the manager is kept as `typed_in_by`, which
# only moderators see. Like imported inputs, it logs no activity: no
# notification, campaign or webhook fires, and no answer leaves the record.
class ManualSurveyResponseService
  CHANNELS = (Idea::CHANNELS - %w[online spreadsheet]).freeze
  DEFAULT_CHANNEL = 'paper'

  def initialize(phase)
    @phase = phase
  end

  # Builds the response without saving it, so the caller can authorize it first.
  def build(channel: nil, typed_in_by: nil)
    Idea.new(
      project: @phase.project,
      creation_phase: @phase,
      phases: [@phase],
      publication_status: 'published',
      anonymous: true,
      channel: channel.presence || DEFAULT_CHANNEL,
      typed_in_by:
    )
  end

  # `answers` maps answer keys to values. Questions left out stay unanswered,
  # even required ones, so a partly filled in paper form can still be added.
  def save!(response, answers)
    answers = answers.to_h.as_json.compact
    raise ApiError.new(:inclusion, field: :channel, value: response.channel) if CHANNELS.exclude?(response.channel)

    ManagerAnswerFields.new(response.custom_form).validate!(answers)
    CustomFieldValuesTransitionService.new.assign!(response, answers)

    raise ApiError.from_record(response) if !response.save

    response
  end
end
