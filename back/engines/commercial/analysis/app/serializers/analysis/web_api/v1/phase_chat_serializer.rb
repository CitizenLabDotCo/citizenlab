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

  belongs_to :phase, serializer: WebApi::V1::PhaseSerializer
  has_one :project, serializer: WebApi::V1::ProjectSerializer do |chat|
    chat.phase.project
  end
end
