# frozen_string_literal: true

require 'rails_helper'

# Inputs deleted by managers wait in a bin before they are deleted for good.
RSpec.describe Idea do
  before { create(:idea_status_proposed) }

  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:manager) { create(:admin) }
  let!(:response) { create(:native_survey_response, project: project, creation_phase: phase) }
  let!(:kept) { create(:native_survey_response, project: project, creation_phase: phase) }

  describe '#binnable?' do
    it 'is true for survey responses, ideas and proposals' do
      expect(response.binnable?).to be true
      expect(create(:idea).binnable?).to be true
      expect(create(:proposal).binnable?).to be true
    end

    it 'is false for drafts, voting options and common ground statements' do
      expect(create(:idea, publication_status: 'draft').binnable?).to be false
      voting_project = create(:single_phase_budgeting_project)
      expect(create(:idea, project: voting_project, phases: voting_project.phases).binnable?).to be false
      expect(create(:common_ground_input).binnable?).to be false
    end

    it 'is false for an idea that is also in a voting phase' do
      ideation_project = create(:project_with_past_ideation_and_active_budgeting_phase)
      idea = create(:idea, project: ideation_project, phases: ideation_project.phases)

      expect(idea.binnable?).to be false
    end
  end

  describe '#move_to_bin!' do
    it 'hides the response everywhere but the bin' do
      response.move_to_bin!(manager)

      expect(described_class.exists?(response.id)).to be false
      expect(phase.ideas).to eq [kept]
      expect(described_class.deleted).to eq [response]
      expect(response.reload.deleted_by).to eq manager
      expect(response.restorable_until).to eq(response.deleted_at + 30.days)
    end

    it 'takes the response out of the phase, project and status counts' do
      status = response.idea_status
      expect { response.move_to_bin!(manager) }
        .to change { phase.reload.ideas_count }.from(2).to(1)
        .and change { project.reload.ideas_count }.from(2).to(1)
        .and change { status.reload.ideas_count }.by(-1)
    end

    it 'keeps the counts right when they are fixed' do
      response.move_to_bin!(manager)
      phase.update_columns(ideas_count: 0)
      project.update_columns(ideas_count: 0)

      IdeasPhase.counter_culture_fix_counts only: %i[phase]
      described_class.counter_culture_fix_counts only: %i[project], skip_unsupported: true

      expect(phase.reload.ideas_count).to eq 1
      expect(project.reload.ideas_count).to eq 1
    end

    it 'saves a response that no longer passes validation' do
      response.update_columns(channel: 'pigeon')

      expect { response.move_to_bin!(manager) }.not_to raise_error
    end
  end

  describe '#restore!' do
    it 'puts the response back as it was' do
      response.move_to_bin!(manager)
      described_class.deleted.find(response.id).restore!

      restored = described_class.find(response.id)
      expect(restored.deleted_at).to be_nil
      expect(restored.deleted_by).to be_nil
      expect(restored.phases).to eq [phase]
      expect(phase.reload.ideas_count).to eq 2
      expect(project.reload.ideas_count).to eq 2
    end
  end

  describe 'deleting a response from the bin' do
    it 'does not count it out twice' do
      response.move_to_bin!(manager)
      described_class.deleted.find(response.id).destroy!

      expect(described_class.with_deleted.exists?(response.id)).to be false
      expect(phase.reload.ideas_count).to eq 1
      expect(project.reload.ideas_count).to eq 1
    end
  end

  describe 'when what the response belongs to is deleted' do
    before { response.move_to_bin!(manager) }

    it 'deletes it with its project' do
      project.destroy!

      expect(described_class.with_deleted.exists?(response.id)).to be false
    end

    it "deletes it with its author's participation data" do
      ParticipantsService.new.destroy_user_participation_data(response.author)

      expect(described_class.with_deleted.exists?(response.id)).to be false
    end

    it 'clears its references to a deleted user' do
      author = response.author
      response.update_columns(assignee_id: manager.id)
      author.destroy!
      manager.destroy!

      binned = described_class.deleted.find(response.id)
      expect(binned.author_id).to be_nil
      expect(binned.assignee_id).to be_nil
      expect(binned.deleted_by_id).to be_nil
    end
  end

  describe '.bin_expired' do
    it 'lists the responses in the bin for longer than 30 days' do
      response.move_to_bin!(manager)
      recent = create(:native_survey_response, project: project, creation_phase: phase)
      recent.move_to_bin!(manager)
      response.update_columns(deleted_at: 31.days.ago)

      expect(described_class.bin_expired).to eq [response]
    end
  end

  describe 'what a response in the bin leaves' do
    before { response.move_to_bin!(manager) }

    it 'leaves the survey results' do
      expect(Surveys::ResultsGenerator.new(phase).generate_results[:totalSubmissions]).to eq 1
    end

    it 'leaves the export' do
      xlsx = Export::Xlsx::InputsGenerator.new.generate_inputs_for_phase(phase.id)

      expect(xlsx_contents(xlsx).first[:rows].size).to eq 1
    end

    it 'leaves the reporting views' do
      expect(Analytics::Reporting::Input.where(id: [response.id])).to be_empty
      expect(Analytics::Reporting::Input.where(id: kept.id)).to exist
    end

    it 'leaves the notifications' do
      notification = create(:native_survey_not_submitted, recipient: manager, idea: response)

      expect(NotificationPolicy::Scope.new(manager, Notification).resolve).not_to include(notification)
    end

    it 'leaves the participant count' do
      expect(ParticipantsService.new.project_participants(project).count).to eq 1
    end
  end

  describe 'an idea' do
    let(:ideation_project) { create(:single_phase_ideation_project) }
    let(:ideation_phase) { ideation_project.phases.first }
    let!(:idea) { create(:idea, project: ideation_project) }
    let!(:other_idea) { create(:idea, project: ideation_project) }
    let(:follower) { create(:user) }

    before do
      create_list(:comment, 2, idea: idea)
      create(:comment, idea: other_idea)
      create(:reaction, reactable: idea, mode: 'up')
      create(:follower, followable: idea, user: follower)
    end

    def counts
      {
        phase_ideas: ideation_phase.reload.ideas_count,
        project_ideas: ideation_project.reload.ideas_count,
        project_comments: ideation_project.comments_count,
        status_ideas: idea.idea_status.reload.ideas_count
      }
    end

    it 'leaves the phase, project and status counts with its comments, and comes back to them' do
      before_bin = counts

      idea.move_to_bin!(manager)
      expect(counts).to eq(
        phase_ideas: before_bin[:phase_ideas] - 1,
        project_ideas: before_bin[:project_ideas] - 1,
        project_comments: before_bin[:project_comments] - 2,
        status_ideas: before_bin[:status_ideas] - 1
      )

      described_class.deleted.find(idea.id).restore!
      expect(counts).to eq before_bin
    end

    it 'keeps the counts right when they are fixed' do
      idea.move_to_bin!(manager)
      expected = counts

      Comment.counter_culture_fix_counts only: [%i[idea project]]
      IdeasPhase.counter_culture_fix_counts only: %i[phase]

      expect(counts).to eq expected
      expect(ideation_project.comments_count).to eq 1
    end

    it 'keeps its comments, reactions and followers, and gives them back when restored' do
      idea.move_to_bin!(manager)

      expect(CommentPolicy::Scope.new(follower, Comment).resolve.where(idea_id: idea.id)).to be_empty
      expect(FollowerPolicy::Scope.new(follower, Follower).resolve).to be_empty

      restored = described_class.deleted.find(idea.id)
      restored.restore!
      restored.reload

      expect(restored.comments.count).to eq 2
      expect(restored.comments_count).to eq 2
      expect(restored.likes_count).to eq 1
      expect(restored.followers.pluck(:user_id)).to eq [follower.id]
    end

    it 'does not count its comments out twice when deleted for good' do
      idea.move_to_bin!(manager)
      described_class.deleted.find(idea.id).destroy!

      expect(Comment.where(idea_id: idea.id)).to be_empty
      expect(ideation_project.reload.comments_count).to eq 1
      expect(ideation_project.ideas_count).to eq 1
      expect(ideation_phase.reload.ideas_count).to eq 1
    end

    it 'leaves the participant count and the reporting views' do
      idea.move_to_bin!(manager)

      expect(Analytics::Reporting::Input.where(id: idea.id)).to be_empty
      other_comment = Comment.find_by!(idea: other_idea)
      expect(ParticipantsService.new.project_participants(ideation_project).pluck(:id))
        .to contain_exactly(other_idea.author_id, other_comment.author_id)
    end

    it 'keeps its slug, so a new idea with the same title gets another one and it can be restored' do
      idea.update!(slug: nil, title_multiloc: { 'en' => 'Plant more trees' })
      idea.move_to_bin!(manager)

      twin = create(:idea, project: ideation_project, slug: nil, title_multiloc: { 'en' => 'Plant more trees' })
      described_class.deleted.find(idea.id).restore!

      expect(twin.slug).to eq 'plant-more-trees-1'
      expect(idea.reload.slug).to eq 'plant-more-trees'
    end

    it 'is deleted with its project, also from the bin' do
      idea.move_to_bin!(manager)
      ideation_project.destroy!

      expect(described_class.with_deleted.exists?(idea.id)).to be false
    end
  end
end
