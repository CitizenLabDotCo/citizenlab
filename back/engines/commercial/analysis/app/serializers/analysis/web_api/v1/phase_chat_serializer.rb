# frozen_string_literal: true

class Analysis::WebApi::V1::PhaseChatSerializer < WebApi::V1::BaseSerializer
  set_type :phase_chat

  attributes :name, :updated_at

  # Where the chat is: its phase and project, to list chats of other places.
  attribute :phase_title_multiloc do |chat|
    chat.phase.title_multiloc
  end

  attribute :project_title_multiloc do |chat|
    chat.phase.project.title_multiloc
  end

  # Says which Manage view of the phase the chat opens in.
  attribute :participation_method do |chat|
    chat.phase.participation_method
  end

  # A moved chat shows a question or summary of the AI analysis screens, read
  # only (see Analysis::Chat).
  attribute :moved_from_analysis do |chat|
    chat.moved?
  end

  # A moved summary has no questions: the chat shows the summary itself. Its
  # text cites inputs as `[<input id>]`, as in the AI analysis screens.
  attribute :moved_summary do |chat|
    summary = chat.moved_from_insight&.insightable
    next if !summary.is_a?(Analysis::Summary)

    {
      summary: summary.summary,
      generated_at: summary.generated_at,
      created_at: summary.created_at,
      inputs_count: summary.inputs_ids&.size || 0,
      filters: summary.filters
    }
  end

  belongs_to :phase, serializer: WebApi::V1::PhaseSerializer
  has_one :project, serializer: WebApi::V1::ProjectSerializer do |chat|
    chat.phase.project
  end
end
