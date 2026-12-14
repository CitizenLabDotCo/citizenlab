# frozen_string_literal: true

require 'rails_helper'

RSpec.describe DeleteExpiredBinnedIdeasJob do
  before { create(:idea_status_proposed) }

  let(:project) { create(:single_phase_native_survey_project) }
  let(:manager) { create(:admin) }

  def move_to_bin(response, deleted_at)
    response.move_to_bin!(manager)
    response.update_columns(deleted_at: deleted_at)
  end

  it 'deletes for good the responses in the bin for more than 30 days, with what belongs to them' do
    expired = create(:native_survey_response, project: project)
    recent = create(:native_survey_response, project: project)
    live = create(:native_survey_response, project: project)
    edit = IdeaAnswerEdit.create!(idea: expired, user: manager, answer_changes: { 'q' => { 'from' => 1, 'to' => 2 } })
    IdeasInputTopic.create!(idea: expired, input_topic: create(:input_topic, project: project))
    move_to_bin(expired, 31.days.ago)
    move_to_bin(recent, 29.days.ago)

    described_class.perform_now

    expect(Idea.with_deleted.exists?(expired.id)).to be false
    expect(Idea.deleted.exists?(recent.id)).to be true
    expect(Idea.exists?(live.id)).to be true
    expect(IdeaAnswerEdit.exists?(edit.id)).to be false
    expect(IdeasInputTopic.where(idea_id: expired.id)).to be_empty
  end

  it 'deletes for good the ideas in the bin for more than 30 days, with their comments' do
    expired = create(:idea)
    recent = create(:idea, project: expired.project)
    comment = create(:comment, idea: expired)
    move_to_bin(expired, 31.days.ago)
    move_to_bin(recent, 29.days.ago)

    described_class.perform_now

    expect(Idea.with_deleted.exists?(expired.id)).to be false
    expect(Comment.exists?(comment.id)).to be false
    expect(Idea.deleted.exists?(recent.id)).to be true
    expect(expired.project.reload.comments_count).to eq 0
  end
end
