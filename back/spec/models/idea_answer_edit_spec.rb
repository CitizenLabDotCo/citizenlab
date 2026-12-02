# frozen_string_literal: true

require 'rails_helper'

RSpec.describe IdeaAnswerEdit do
  let(:response) do
    create(:idea_status_proposed)
    create(:native_survey_response)
  end
  let(:editor) { create(:admin) }
  let!(:edit) { create_edit }

  def create_edit
    described_class.create!(idea: response, user: editor, answer_changes: [{ 'key' => 'pet', 'old' => 'cat', 'new' => 'dog' }])
  end

  it 'is deleted with its response, even when callbacks are skipped' do
    IdeasPhase.where(idea: response).delete_all
    Idea.where(id: response.id).delete_all

    expect(described_class.exists?(edit.id)).to be false
  end

  it 'is deleted with the project of its response' do
    response.project.destroy!

    expect(described_class.exists?(edit.id)).to be false
  end

  it 'keeps the change when its editor is deleted' do
    editor.destroy!

    expect(edit.reload.user).to be_nil
  end
end
