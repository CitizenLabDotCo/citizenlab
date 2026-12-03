# frozen_string_literal: true

require 'rails_helper'

describe WebApi::V1::IdeaSerializer do
  context "with 'abbreviated user names' enabled" do
    before { SettingsService.new.activate_feature! 'abbreviated_user_names' }

    let(:jane) { create(:user, first_name: 'Jane', last_name: 'Doe') }
    let(:john) { create(:user, first_name: 'John', last_name: 'Smith') }
    let(:admin) { create(:admin, first_name: 'Thomas', last_name: 'Anderson') }

    it 'abbreviates the author name' do
      jane_idea = create(:idea, author: jane)
      last_name = described_class
        .new(jane_idea, params: { current_user: john })
        .serializable_hash
        .dig(:data, :attributes, :author_name)
      expect(last_name).to eq 'Jane D.'
    end

    it 'does not abbreviate user names for admins' do
      jane_idea = create(:idea, author: jane)
      last_name = described_class
        .new(jane_idea, params: { current_user: admin })
        .serializable_hash
        .dig(:data, :attributes, :author_name)
      expect(last_name).to eq 'Jane Doe'

      admin_idea = create(:idea, author: admin)
      last_name = described_class
        .new(admin_idea, params: { current_user: john })
        .serializable_hash
        .dig(:data, :attributes, :author_name)
      expect(last_name).to eq 'Thomas Anderson'
    end
  end

  context 'when serializing internal comments count of idea' do
    let(:project) { create(:project) }
    let(:idea) { create(:idea, project: project) }

    before do
      create_list(:internal_comment, 2, idea: idea)
      idea.reload
    end

    context 'when current user is nil (visitor)' do
      it 'does not include internal comments count' do
        expect(internal_comments_count_for_current_user(idea, nil)).to be_nil
      end
    end

    context 'when current user is regular user' do
      it 'does not include internal comments count' do
        expect(internal_comments_count_for_current_user(idea, create(:user))).to be_nil
      end
    end

    context "when current user is moderator of idea's project" do
      it 'includes internal comments count' do
        moderator = create(:project_moderator, projects: [project])
        expect(internal_comments_count_for_current_user(idea, moderator)).to eq 2
      end
    end

    context "when current user is moderator, but not of idea's project" do
      it 'does not include internal comments count' do
        moderator = create(:project_moderator, projects: [create(:project)])
        expect(internal_comments_count_for_current_user(idea, moderator)).to be_nil
      end
    end

    context 'when current user is admin' do
      it 'includes internal comments count' do
        expect(internal_comments_count_for_current_user(idea, create(:admin))).to eq 2
      end
    end
  end

  context 'for a proposal' do
    let(:user) { nil }
    let(:proposal) { create(:proposal) }
    let(:result) { described_class.new(proposal, params: { current_user: user }).serializable_hash }

    describe 'expires_at' do
      let(:expire_days_limit) { 5 }

      before { proposal.creation_phase.update!(expire_days_limit: expire_days_limit) }

      it 'returns the sum of expire_days_limit and published_at when published' do
        proposal.update!(publication_status: 'published', published_at: '2024-07-20 20:00')
        expires_at = result.dig(:data, :attributes, :expires_at)
        expect(expires_at).to eq Time.zone.parse('2024-07-25T20:00:00')
      end

      it 'returns nil for draft proposals' do
        proposal.update!(publication_status: 'draft')
        expect(result.dig(:data, :attributes, :expires_at)).to be_nil
      end
    end

    describe 'reacting_threshold' do
      let(:reacting_threshold) { 5 }

      before { proposal.creation_phase.update!(reacting_threshold: reacting_threshold) }

      it 'returns the reacting_threshold from the creation phase' do
        proposal.update!(likes_count: 2)
        expect(result.dig(:data, :attributes, :reacting_threshold)).to eq reacting_threshold
      end
    end
  end

  describe 'manual votes' do
    let(:admin) { create(:admin) }
    let(:project) { create(:single_phase_single_voting_project) }
    let(:phase) { project.phases.first }
    let(:params) { { current_user: current_user, phase: phase } }
    let(:input) do
      create(:idea, project: project, phases: project.phases).tap do |idea|
        idea.set_manual_votes(5, admin)
        idea.save!
      end
    end
    let(:result) { described_class.new(input, params: params).serializable_hash }
    let(:current_user) { create(:project_moderator, projects: [project]) }

    before do
      create(:baskets_idea, basket: create(:basket, phase: phase), idea: input, votes: 1)
      create(:baskets_idea, basket: create(:basket, phase: phase), idea: input, votes: 1)
      # 2 days, not 1: a 1-day phase whose start lands on a DST spring-forward day is
      # only 23h, which is < MIN_DURATION (24h) and fails validation.
      phase.update!(end_at: phase.start_at + 2.days)
      other_phase = create(:budgeting_phase, project: phase.project, start_at: phase.end_at + 1.day, end_at: phase.end_at + 10.days)
      create(:baskets_idea, basket: create(:basket, phase: other_phase), idea: input, votes: 1)
      Basket.update_counts(phase)
    end

    context 'when the current user moderates the idea' do
      it 'includes who modified the manual votes when' do
        expect(result.dig(:data, :attributes, :manual_votes_amount)).to eq 5
        expect(result.dig(:data, :attributes, :total_votes)).to eq 7
        expect(result.dig(:data, :relationships, :manual_votes_last_updated_by, :data, :id)).to eq admin.id
        expect(result.dig(:data, :attributes, :manual_votes_last_updated_at)).to be_present
      end

      context 'without manual votes' do
        let(:input) { create(:idea, project: project, phases: project.phases) }

        it 'does not include manual votes' do
          expect(result.dig(:data, :attributes, :manual_votes_amount)).to be_nil
          expect(result.dig(:data, :attributes, :total_votes)).to eq 2
          expect(result.dig(:data, :relationships, :manual_votes_last_updated_by, :data, :id)).to be_blank
          expect(result.dig(:data, :attributes, :manual_votes_last_updated_at)).to be_blank
        end
      end

      context 'without phase param' do
        let(:params) { { current_user: current_user } }

        it 'does not include the total votes' do
          expect(result.dig(:data, :attributes, :manual_votes_amount)).to eq 5
          expect(result.dig(:data, :attributes, :total_votes)).to be_nil
          expect(result.dig(:data, :relationships, :manual_votes_last_updated_by, :data, :id)).to eq admin.id
          expect(result.dig(:data, :attributes, :manual_votes_last_updated_at)).to be_present
        end
      end
    end

    context 'when the current user does not moderate the idea' do
      let(:current_user) { create(:project_moderator) }

      it 'does not include who modified the manual votes when' do
        expect(result.dig(:data, :attributes, :manual_votes_amount)).to eq 5
        expect(result.dig(:data, :attributes, :total_votes)).to eq 7
        expect(result.dig(:data, :relationships, :manual_votes_last_updated_by, :data, :id)).to be_blank
        expect(result.dig(:data, :attributes, :manual_votes_last_updated_at)).to be_blank
      end
    end
  end

  describe 'supports_public_visibility' do
    def supports_public_visibility(idea)
      described_class
        .new(idea, params: { current_user: nil })
        .serializable_hash
        .dig(:data, :attributes, :supports_public_visibility)
    end

    it 'is true for an ideation input' do
      expect(supports_public_visibility(create(:idea))).to be true
    end

    it 'is true for a proposal' do
      expect(supports_public_visibility(create(:proposal))).to be true
    end

    it 'is false for a native survey response' do
      create(:idea_status_proposed)
      expect(supports_public_visibility(create(:native_survey_response))).to be false
    end
  end

  describe 'edited_by_manager_at' do
    let(:edited_at) { Time.zone.parse('2026-11-30 10:00') }
    let(:survey_response) do
      create(:idea_status_proposed)
      create(:native_survey_response, edited_by_manager_at: edited_at)
    end

    def attributes_for(user)
      described_class.new(survey_response, params: { current_user: user }).serializable_hash.dig(:data, :attributes)
    end

    it 'is shown to the managers of the project' do
      moderator = create(:project_moderator, projects: [survey_response.project])
      expect(attributes_for(moderator)[:edited_by_manager_at]).to eq edited_at
    end

    it 'is hidden from the respondent' do
      expect(attributes_for(survey_response.author)).not_to have_key(:edited_by_manager_at)
    end
  end

  describe 'answers_editable' do
    let(:channel) { 'paper' }
    let(:survey_response) do
      create(:idea_status_proposed)
      create(:native_survey_response, channel:)
    end

    def answers_editable_for(user)
      described_class.new(survey_response, params: { current_user: user }).serializable_hash.dig(:data, :attributes)
    end

    it 'is true for the managers of the project on a paper response' do
      moderator = create(:project_moderator, projects: [survey_response.project])
      expect(answers_editable_for(moderator)[:answers_editable]).to be true
    end

    context 'on an online response' do
      let(:channel) { 'online' }

      it 'is false for the managers of the project' do
        expect(answers_editable_for(create(:admin))[:answers_editable]).to be false
      end
    end

    it 'is hidden from the respondent' do
      expect(answers_editable_for(survey_response.author)).not_to have_key(:answers_editable)
    end
  end

  describe 'input_topics' do
    let(:idea) { create(:idea) }
    let(:public_tag) { create(:input_topic, project: idea.project) }
    let(:internal_tag) { create(:input_topic, project: idea.project, internal: true) }
    let(:child_of_internal_tag) { create(:input_topic, project: idea.project, parent: create(:input_topic, project: idea.project, internal: true)) }

    before { idea.input_topics = [public_tag, internal_tag, child_of_internal_tag] }

    def input_topic_ids_for(user)
      described_class.new(idea.reload, params: { current_user: user }).serializable_hash
        .dig(:data, :relationships, :input_topics, :data).pluck(:id)
    end

    it 'shows only the public tags to a resident' do
      expect(input_topic_ids_for(create(:user))).to eq [public_tag.id]
      expect(input_topic_ids_for(nil)).to eq [public_tag.id]
    end

    it 'shows the internal tags too to a moderator of the project' do
      moderator = create(:project_moderator, projects: [idea.project])
      expect(input_topic_ids_for(moderator)).to contain_exactly(public_tag.id, internal_tag.id, child_of_internal_tag.id)
    end

    context 'with auto tags' do
      let(:auto_public_tag) { create(:input_topic, project: idea.project) }

      before { IdeasInputTopic.create!(idea:, input_topic: auto_public_tag, auto_tagging_method: 'sentiment') }

      def auto_topic_ids_for(user)
        described_class.new(idea.reload, params: { current_user: user }).serializable_hash.dig(:data, :attributes, :auto_topic_ids)
      end

      it 'never shows them to a resident, even on a public tag' do
        expect(input_topic_ids_for(create(:user))).to eq [public_tag.id]
        expect(auto_topic_ids_for(create(:user))).to be_nil
      end

      it 'lists them apart to a moderator of the project' do
        moderator = create(:project_moderator, projects: [idea.project])
        expect(input_topic_ids_for(moderator)).to include(auto_public_tag.id)
        expect(auto_topic_ids_for(moderator)).to eq [auto_public_tag.id]
      end
    end
  end

  def internal_comments_count_for_current_user(idea, current_user)
    described_class
      .new(idea, params: { current_user: current_user })
      .serializable_hash
      .dig(:data, :attributes, :internal_comments_count)
  end
end
