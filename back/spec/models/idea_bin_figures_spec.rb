# frozen_string_literal: true

require 'rails_helper'

# Moving an input to the bin takes it out of every count and report, with the
# activity on it, and restoring it puts back exactly what was there.
RSpec.describe Idea do
  before_all { Analytics::PopulateDimensionsService.populate_types }

  let(:manager) { create(:admin) }
  let(:phase) { project.phases.first }

  def figures
    ids = [project.id]
    {
      project_ideas: project.reload.ideas_count,
      project_comments: project.comments_count,
      phase_ideas: phase.reload.ideas_count,
      participants: ParticipantsService.new.project_participants(project).count,
      participants_count: ParticipantsService.new.project_participants_count(project),
      fact_posts: Analytics::FactPost.where(dimension_project_id: project.id).count,
      fact_participations: Analytics::FactParticipation.where(dimension_project_id: project.id)
        .joins(:dimension_type).group('analytics_dimension_types.name', 'analytics_dimension_types.parent').count,
      inputs: Analytics::Reporting::Input.for_projects(ids).count,
      answers: Analytics::Reporting::InputQuestionAnswer.for_projects(ids).count,
      comments: Analytics::Reporting::Comment.for_projects(ids).count,
      reactions: Analytics::Reporting::InputReaction.for_projects(ids).count,
      official_feedbacks: Analytics::Reporting::OfficialFeedback.for_projects(ids).count,
      status_changes: Analytics::Reporting::InputStatusChange.for_projects(ids).count,
      imports: Analytics::Reporting::InputImport.for_projects(ids).count,
      contributions: Analytics::Reporting::Contribution.for_projects(ids).group(:type).count,
      reporting_participants: Analytics::Reporting::Participant.for_projects(ids).count,
      moderations: Moderation::Moderation.where(project_id: project.id).group(:moderatable_type).count
    }
  end

  # The figures, with each change applied. Nested counts take a hash of changes.
  def changed(figures, changes)
    figures.merge(changes) do |_key, value, change|
      change.is_a?(Hash) ? value.merge(change) { |_k, v, c| v + c }.reject { |_k, v| v.zero? } : value + change
    end
  end

  describe 'an idea with comments, reactions, feedback, a status change and an import' do
    let(:project) { create(:single_phase_ideation_project) }
    let!(:idea) { create(:idea, project: project) }
    let!(:other_idea) { create(:idea, project: project) }

    before do
      comments = create_list(:comment, 2, idea: idea)
      create(:reaction, reactable: idea)
      create(:comment_reaction, reactable: comments.first)
      create(:official_feedback, idea: idea)
      create(:changed_status_activity, item: idea)
      create(:idea_import, idea: idea)

      create(:reaction, reactable: create(:comment, idea: other_idea))
      create(:official_feedback, idea: other_idea)
    end

    it 'drops exactly the idea and its activity from the figures, and puts them back when restored' do
      before_bin = figures
      own_counts = idea.reload.attributes.slice('comments_count', 'likes_count', 'official_feedbacks_count')

      idea.move_to_bin!(manager)
      SideFxIdeaService.new.after_move_to_bin(idea, manager)

      # The idea's author, both commenters and both reactors took part only here.
      expect(figures).to eq changed(before_bin, {
        project_ideas: -1, project_comments: -2, phase_ideas: -1,
        participants: -5, participants_count: -5, reporting_participants: -5,
        fact_posts: -1,
        fact_participations: { %w[idea post] => -1, %w[comment idea] => -2, %w[reaction idea] => -1, %w[reaction comment] => -1 },
        inputs: -1, answers: 0, comments: -2, reactions: -1, official_feedbacks: -1, status_changes: -1, imports: -1,
        contributions: { 'input' => -1, 'comment' => -2, 'reaction' => -2 },
        moderations: { 'Idea' => -1, 'Comment' => -2 }
      })

      restored = described_class.deleted.find(idea.id)
      restored.restore!
      SideFxIdeaService.new.after_restore(restored, manager)

      expect(figures).to eq before_bin
      expect(restored.reload.attributes.slice(*own_counts.keys)).to eq own_counts
    end
  end

  describe 'a survey response' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:question) { create(:custom_field_linear_scale, resource: create(:custom_form, participation_context: phase)) }
    let!(:response) do
      create(:idea_status_proposed)
      create(:native_survey_response, project: project, creation_phase: phase)
    end

    before do
      create(:native_survey_response, project: project, creation_phase: phase)
      described_class.find_each { |input| create(:custom_field_answer, answerable: input, custom_field: question, value: 4) }
    end

    it 'drops exactly the response from the figures, and puts it back when restored' do
      before_bin = figures

      response.move_to_bin!(manager)
      SideFxIdeaService.new.after_move_to_bin(response, manager)

      expect(figures).to eq changed(before_bin, {
        project_ideas: -1, phase_ideas: -1,
        participants: -1, participants_count: -1, reporting_participants: -1,
        fact_participations: { ['survey', nil] => -1 },
        inputs: -1, answers: -1,
        contributions: { 'input' => -1 },
        moderations: { 'Idea' => -1 }
      })

      restored = described_class.deleted.find(response.id)
      restored.restore!
      SideFxIdeaService.new.after_restore(restored, manager)

      expect(figures).to eq before_bin
    end
  end
end
