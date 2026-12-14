require 'rails_helper'

RSpec.describe Insights::IdeationPhaseInsightsService do
  let(:phase) { create(:ideation_phase, start_at: 17.days.ago, end_at: 2.days.ago) }
  let(:service) { described_class.new(phase) }

  let(:user1) { create(:user) }
  let!(:idea1) { create(:idea, phases: [phase], created_at: 20.days.ago, published_at: 20.days.ago, author: user1) } # before phase start
  let!(:idea2) { create(:idea, phases: [phase], created_at: 10.days.ago, published_at: 10.days.ago, author: user1) } # during phase
  let!(:idea3) { create(:idea, phases: [phase], created_at: 1.day.ago, published_at: 1.day.ago, author: user1) } # after phase end

  let(:user2) { create(:user) }
  let!(:idea4) { create(:idea, phases: [phase], created_at: 10.days.ago, published_at: 10.days.ago, author: user2) } # during phase
  let!(:idea5) { create(:idea, phases: [phase], created_at: 10.days.ago, published_at: nil, author: user2, publication_status: 'draft') } # during phase, but not published

  let!(:idea6) { create(:idea, phases: [phase], created_at: 10.days.ago, published_at: 10.days.ago, author: nil, author_hash: 'some_author_hash') } # during phase, no author (e.g. anonymous participation)
  let!(:idea7) { create(:idea, phases: [phase], created_at: 10.days.ago, published_at: 10.days.ago, author: nil, author_hash: nil) } # during phase, no author nor author_hash (e.g. imported idea)

  let!(:comment1) { create(:comment, idea: idea1, created_at: 20.days.ago, author: user1) } # before phase start
  let!(:comment2) { create(:comment, idea: idea1, created_at: 10.days.ago, author: user1) } # during phase
  let!(:comment3) { create(:comment, idea: idea1, created_at: 1.day.ago, author: user1) } # after phase end

  let!(:comment4) { create(:comment, idea: idea1, created_at: 10.days.ago, author: user2) } # during phase

  let!(:comment5) { create(:comment, idea: idea1, created_at: 10.days.ago, author: nil, author_hash: 'some_author_hash') } # during phase, no author
  let!(:comment6) { create(:comment, idea: idea1, created_at: 10.days.ago, author: nil, author_hash: nil) } # during phase, no author nor author_hash

  let!(:reaction1) { create(:reaction, reactable: idea1, created_at: 20.days.ago, user: user1, mode: 'up') } # before phase start
  let!(:reaction2) { create(:reaction, reactable: idea2, created_at: 10.days.ago, user: user1, mode: 'up') } # during phase
  let!(:reaction3) { create(:reaction, reactable: idea3, created_at: 1.day.ago, user: user1, mode: 'up') } # after phase end

  let!(:reaction4) { create(:reaction, reactable: idea2, created_at: 10.days.ago, user: user2, mode: 'down') } # during phase

  let!(:reaction5) { create(:reaction, reactable: idea1, created_at: 10.days.ago, user: nil, mode: 'up') } # during phase, no user

  describe '#participations_posting_idea' do
    it 'returns the participation ideas published data for published ideas published during phase' do
      participations_posting_idea = service.send(:participations_posting_idea)

      expect(participations_posting_idea).to contain_exactly({
        item_id: idea2.id,
        action: 'posting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Idea',
        participant_id: user1.id,
        user_custom_field_values: {}
      }, {
        item_id: idea4.id,
        action: 'posting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Idea',
        participant_id: user2.id,
        user_custom_field_values: {}
      }, {
        item_id: idea6.id,
        action: 'posting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Idea',
        participant_id: 'some_author_hash',
        user_custom_field_values: {}
      }, {
        item_id: idea7.id,
        action: 'posting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Idea',
        participant_id: idea7.id,
        user_custom_field_values: {}
      })

      first_participation = participations_posting_idea.first
      expect(first_participation[:acted_at])
        .to be_within(1.second).of(Idea.find(first_participation[:item_id]).published_at)
    end

    it 'adds user custom field values as expected' do
      field1, field2, field3, field4 = %w[field_1 field_2 field_3 field_4].map { |key| create(:custom_field, key: key) }
      create(:custom_field_answer, answerable: user1, custom_field: field1, value: 'value_1u')
      create(:custom_field_answer, answerable: user1, custom_field: field2, value: 'value_2u')

      prefix = UserFieldsInFormService.prefix
      create(:custom_field_answer, answerable: idea2, key: "#{prefix}field_1", custom_field: field1, value: 'value_1i')
      create(:custom_field_answer, answerable: idea2, custom_field: field3, value: 'value_3i')
      create(:custom_field_answer, answerable: idea2, key: "#{prefix}field_4", custom_field: field4, value: 'value_4i')

      participations_posting_idea = service.send(:participations_posting_idea)
      idea2_participation = participations_posting_idea.find { |p| p[:item_id] == idea2.id }

      # We expect that:
      # - field_1 value comes from idea2 (item), preferred over value from user1, which collides after removing key prefix
      # - field_2 comes from user1 custom_field_values (not present in idea2)
      # - field_3 filtered from idea2 (item) custom_field_values (no prefix)
      # - field_4 comes from idea2 (item) custom_field_values, with key prefix removed
      expect(idea2_participation[:user_custom_field_values]).to eq({ 'field_1' => 'value_1i', 'field_2' => 'value_2u', 'field_4' => 'value_4i' })
    end

    it 'correctly handles phases with no end date' do
      phase.update!(end_at: nil)
      participations_posting_idea = service.send(:participations_posting_idea)

      expect(participations_posting_idea.pluck(:item_id)).to contain_exactly(idea2.id, idea3.id, idea4.id, idea6.id, idea7.id)
    end

    it 'does not include ideas that are not published' do
      participations_posting_idea = service.send(:participations_posting_idea)

      idea_ids = participations_posting_idea.map { |p| p[:item_id] }
      expect(idea_ids).not_to include(idea5.id)
    end

    it 'does not include non-transitive ideas' do
      idea2.creation_phase_id = phase.id
      idea2.save!(validate: false) # skip validations to allow non-transitive idea
      participations_posting_idea = service.send(:participations_posting_idea)

      idea_ids = participations_posting_idea.map { |p| p[:item_id] }
      expect(idea_ids).not_to include(idea2.id)
    end
  end

  describe '#participations_commenting_idea' do
    it 'returns the participation idea comments data for comments posted during phase' do
      participations_commenting_idea = service.send(:participations_commenting_idea)

      expect(participations_commenting_idea).to contain_exactly({
        item_id: comment2.id,
        action: 'commenting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Comment',
        participant_id: user1.id,
        user_custom_field_values: {}
      }, {
        item_id: comment4.id,
        action: 'commenting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Comment',
        participant_id: user2.id,
        user_custom_field_values: {}
      }, {
        item_id: comment5.id,
        action: 'commenting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Comment',
        participant_id: 'some_author_hash',
        user_custom_field_values: {}
      }, {
        item_id: comment6.id,
        action: 'commenting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Comment',
        participant_id: comment6.id,
        user_custom_field_values: {}
      })

      first_participation = participations_commenting_idea.first
      expect(first_participation[:acted_at])
        .to be_within(1.second).of(Comment.find(first_participation[:item_id]).created_at)
    end

    it 'correctly handles phases with no end date' do
      phase.update!(end_at: nil)
      participations_commenting_idea = service.send(:participations_commenting_idea)

      expect(participations_commenting_idea.pluck(:item_id)).to contain_exactly(comment2.id, comment3.id, comment4.id, comment5.id, comment6.id)
    end
  end

  describe '#participations_reacting_idea' do
    it 'returns the participation idea reactions data for reactions made during phase' do
      participations_reacting_idea = service.send(:participations_reacting_idea)

      expect(participations_reacting_idea).to contain_exactly({
        item_id: reaction2.id,
        action: 'reacting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Reaction',
        participant_id: user1.id,
        user_custom_field_values: {}
      }, {
        item_id: reaction4.id,
        action: 'reacting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Reaction',
        participant_id: user2.id,
        user_custom_field_values: {}
      }, {
        item_id: reaction5.id,
        action: 'reacting_idea',
        acted_at: a_kind_of(Time),
        classname: 'Reaction',
        participant_id: reaction5.id,
        user_custom_field_values: {}
      })

      first_participation = participations_reacting_idea.first
      expect(first_participation[:acted_at])
        .to be_within(1.second).of(Reaction.find(first_participation[:item_id]).created_at)
    end

    it 'correctly handles phases with no end date' do
      phase.update!(end_at: nil)
      participations_reacting_idea = service.send(:participations_reacting_idea)

      expect(participations_reacting_idea.pluck(:item_id)).to contain_exactly(reaction2.id, reaction3.id, reaction4.id, reaction5.id)
    end
  end

  describe '#phase_participations' do
    it 'returns the expected aggregation of sets of participations' do
      participations = service.send(:phase_participations)

      expect(participations).to eq({
        posting_idea: service.send(:participations_posting_idea),
        commenting_idea: service.send(:participations_commenting_idea),
        reacting_idea: service.send(:participations_reacting_idea)
      })
    end
  end

  describe '#call' do
    let(:admin) { create(:admin) }

    before do
      admin_idea = create(:idea, phases: [phase], created_at: 10.days.ago, published_at: 10.days.ago, author: admin)
      create(:reaction, reactable: admin_idea, created_at: 10.days.ago, user: admin, mode: 'up')
    end

    it 'reports no excluded participations when admins and moderators are included' do
      result = service.call

      expect(result[:excluded_admin_and_moderator_participations]).to eq(0)
      expect(result[:metrics]['ideation']).to include(ideas_posted: 5, reactions: 4)
    end

    it 'counts the participations it leaves out of the metrics' do
      result = described_class.new(phase, exclude_admins_and_moderators: true).call

      expect(result[:excluded_admin_and_moderator_participations]).to eq(2)
      expect(result[:metrics]['ideation']).to include(ideas_posted: 4, reactions: 3)
    end
  end

  describe 'phase_participation_method_metrics' do
    let(:user1) { create(:user) }
    let(:participation1) { create(:posting_idea_participation, acted_at: 10.days.ago, user: user1) }
    let(:participation2) { create(:posting_idea_participation, acted_at: 5.days.ago, user: user1) }
    let(:participation3) { create(:commenting_idea_participation, acted_at: 10.days.ago, user: user1) }
    let(:participation4) { create(:commenting_idea_participation, acted_at: 5.days.ago, user: user1) }
    let(:participation5) { create(:reacting_idea_participation, acted_at: 10.days.ago, user: user1) }
    let(:participation6) { create(:reacting_idea_participation, acted_at: 5.days.ago, user: user1) }

    let(:participations) do
      {
        posting_idea: [participation1, participation2],
        commenting_idea: [participation3, participation4],
        reacting_idea: [participation5, participation6]
      }
    end

    it 'calculates the correct metrics' do
      metrics = service.send(:phase_participation_method_metrics, participations)

      expect(metrics).to eq({
        ideas_posted: 2,
        ideas_posted_7_day_percent_change: 100.0, # from 1 posted by 7-days ago, to 2 posted now = 100% change
        comments_posted: 2,
        comments_posted_7_day_percent_change: 100.0, # from 1 posted by 7-days ago, to 2 posted now = 100% change
        reactions: 2,
        reactions_7_day_percent_change: 100.0 # from 1 reaction by 7-days ago, to 2 reactions now = 100% change
      })
    end
  end
end
