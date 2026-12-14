# frozen_string_literal: true

require 'rails_helper'

describe SortByParamsService do
  subject(:service) { described_class.new }

  let(:params) { { sort: sort, phase: phase_id } }
  let(:phase_id) { nil }
  let(:user) { create(:user) }

  describe 'sort_ideas' do
    let(:timeline_project) { create(:project_with_phases) }
    let(:ideas) do
      [
        {
          published_at: Time.now,
          author: create(:user, first_name: 'Sean', last_name: 'Connery'),
          likes_count: 5,
          dislikes_count: 2,
          baskets_count: 1,
          votes_count: 2,
          manual_votes_amount: 5,
          comments_count: 7,
          budget: 10,
          official_feedbacks_count: 1
        },
        {
          published_at: Time.now - 1.hour,
          author: create(:user, first_name: 'Sean', last_name: 'Penn'),
          likes_count: 3,
          dislikes_count: 5,
          baskets_count: 2,
          votes_count: 4,
          comments_count: 5,
          budget: 20,
          official_feedbacks_count: 3
        },
        {
          published_at: Time.now + 2.days,
          author: create(:user, first_name: 'Jodie', last_name: 'Foster'),
          likes_count: 0,
          dislikes_count: 0,
          baskets_count: 3,
          votes_count: 3,
          manual_votes_amount: 2,
          comments_count: 2,
          budget: 30
        }
      ].map do |attributes|
        create(:idea, project: timeline_project, **attributes)
      end
    end
    let(:idea_scope) { Idea.where(id: ideas) }
    let(:result_record_ids) { service.sort_ideas(idea_scope, params, user).pluck(:id) }

    describe 'new' do
      let(:sort) { 'new' }
      let(:expected_record_ids) { [ideas[2].id, ideas[0].id, ideas[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-new' do
      let(:sort) { '-new' }
      let(:expected_record_ids) { [ideas[1].id, ideas[0].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe do
      before do
        %w[proposed accepted implemented].map.with_index do |code, i|
          create(:idea_status, code: code, ordering: i)
        end
      end

      let(:ideas) do
        [
          IdeaStatus.find_by(code: 'implemented'),
          IdeaStatus.find_by(code: 'proposed'),
          IdeaStatus.find_by(code: 'accepted')
        ].map do |status|
          create(:idea, project: timeline_project, idea_status: status)
        end
      end

      describe 'status' do
        let(:sort) { 'status' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-status' do
        let(:sort) { '-status' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'status_priority' do
        let(:sort) { 'status_priority' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end

        context 'when inputs share a status' do
          let(:ideas) do
            proposed = IdeaStatus.find_by(code: 'proposed')
            [2.days.ago, 1.hour.ago, 3.days.ago].map do |published_at|
              create(:idea, project: timeline_project, idea_status: proposed, published_at: published_at)
            end
          end
          let(:expected_record_ids) { [ideas[1].id, ideas[0].id, ideas[2].id] }

          it 'returns the newest first' do
            expect(result_record_ids).to eq expected_record_ids
          end
        end
      end
    end

    describe 'trending' do
      let(:sort) { 'trending' }

      it 'returns the ids in trending order' do
        sorted_scope = idea_scope.order(created_at: :desc)
        expect_any_instance_of(TrendingIdeaService)
          .to receive(:sort_trending).with(idea_scope).and_return(sorted_scope)
        expect(result_record_ids).to eq(sorted_scope.ids)
      end
    end

    describe '-trending' do
      let(:sort) { '-trending' }

      it 'returns the ids in reverse trending order' do
        sorted_scope = idea_scope.order(created_at: :desc)
        expect_any_instance_of(TrendingIdeaService)
          .to receive(:sort_trending).with(idea_scope).and_return(sorted_scope)
        expect(result_record_ids).to eq(sorted_scope.ids.reverse)
      end
    end

    describe 'author_name' do
      let(:sort) { 'author_name' }
      let(:expected_record_ids) { [ideas[1].id, ideas[0].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-author_name' do
      let(:sort) { '-author_name' }
      let(:expected_record_ids) { [ideas[2].id, ideas[0].id, ideas[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe do
      let(:user) { create(:user, locale: 'en') }
      let(:ideas) do
        [
          { 'en' => 'banana', 'nl-BE' => 'appel' },
          { 'nl-BE' => 'zonder engelse titel' },
          { 'en' => 'Apple' },
          { 'en' => 'cherry' }
        ].map do |title_multiloc|
          create(:idea, project: timeline_project, title_multiloc: title_multiloc)
        end
      end

      describe 'title' do
        let(:sort) { 'title' }

        it 'orders by the title in the user locale, missing titles last' do
          expect(result_record_ids).to eq [ideas[3], ideas[0], ideas[2], ideas[1]].map(&:id)
        end
      end

      describe '-title' do
        let(:sort) { '-title' }

        it 'orders by the title in the user locale, missing titles last' do
          expect(result_record_ids).to eq [ideas[2], ideas[0], ideas[3], ideas[1]].map(&:id)
        end
      end
    end

    describe do
      let(:admin_named) { ->(first_name) { create(:admin, first_name: first_name, last_name: 'Smith') } }
      let(:ideas) do
        [admin_named.call('bea'), nil, admin_named.call('Adam')].map do |assignee|
          create(:idea, project: timeline_project, assignee: assignee)
        end
      end

      describe 'assignee' do
        let(:sort) { 'assignee' }

        it 'orders by the assignee name, unassigned last' do
          expect(result_record_ids).to eq [ideas[0], ideas[2], ideas[1]].map(&:id)
        end
      end

      describe '-assignee' do
        let(:sort) { '-assignee' }

        it 'orders by the assignee name, unassigned last' do
          expect(result_record_ids).to eq [ideas[2], ideas[0], ideas[1]].map(&:id)
        end
      end
    end

    describe 'popular' do
      let(:sort) { 'popular' }
      let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-popular' do
      let(:sort) { '-popular' }
      let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'random' do
      let(:sort) { 'random' }
      let(:expected_record_ids) { Idea.order_random(user).pluck(:id) }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'likes_count' do
      let(:sort) { 'likes_count' }
      let(:expected_record_ids) { [ideas[0].id, ideas[1].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-likes_count' do
      let(:sort) { '-likes_count' }
      let(:expected_record_ids) { [ideas[2].id, ideas[1].id, ideas[0].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'dislikes_count' do
      let(:sort) { 'dislikes_count' }
      let(:expected_record_ids) { [ideas[1].id, ideas[0].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-dislikes_count' do
      let(:sort) { '-dislikes_count' }
      let(:expected_record_ids) { [ideas[2].id, ideas[0].id, ideas[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    context 'not in a phase' do
      describe 'baskets_count' do
        let(:sort) { 'baskets_count' }
        let(:expected_record_ids) { [ideas[2].id, ideas[1].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-baskets_count' do
        let(:sort) { '-baskets_count' }
        let(:expected_record_ids) { [ideas[0].id, ideas[1].id, ideas[2].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'votes_count' do
        let(:sort) { 'votes_count' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-votes_count' do
        let(:sort) { '-votes_count' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'total_votes' do
        let(:sort) { 'total_votes' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-total_votes' do
        let(:sort) { '-total_votes' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'total_baskets' do
        let(:sort) { 'total_baskets' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-total_baskets' do
        let(:sort) { '-total_baskets' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'manual_votes_amount' do
        let(:sort) { 'manual_votes_amount' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-manual_votes_amount' do
        let(:sort) { '-manual_votes_amount' }
        let(:expected_record_ids) { [ideas[2].id, ideas[0].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end
    end

    context 'in a phase' do
      let(:project_with_phases) { create(:project_with_phases) }
      let!(:ideas) do
        [
          create(:idea, project: project_with_phases),
          create(:idea, project: project_with_phases, manual_votes_amount: 2),
          create(:idea, project: project_with_phases, manual_votes_amount: 10)
        ]
      end
      let!(:ideas_phases) do
        [
          { idea: ideas[0], phase: project_with_phases.phases.first, baskets_count: 5, votes_count: 2 },
          { idea: ideas[1], phase: project_with_phases.phases.first, baskets_count: 2, votes_count: 4 },
          { idea: ideas[2], phase: project_with_phases.phases.first, baskets_count: 3, votes_count: 3 }
        ]
          .map do |attributes|
          attributes[:idea].update!(phases: [])
          create(:ideas_phase, **attributes)
        end
      end
      let(:phase_id) { project_with_phases.phases.first.id }
      let(:idea_scope) { Idea.submitted_or_published.where(id: ideas) }

      describe 'baskets_count' do
        let(:sort) { 'baskets_count' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end

        it 'does not return draft ideas' do
          ideas << create(:idea, project: project_with_phases, publication_status: 'draft')
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-baskets_count' do
        let(:sort) { '-baskets_count' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'votes_count' do
        let(:sort) { 'votes_count' }
        let(:expected_record_ids) { [ideas[1].id, ideas[2].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end

        it 'does not return draft ideas' do
          ideas << create(:idea, project: project_with_phases, publication_status: 'draft')
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-votes_count' do
        let(:sort) { '-votes_count' }
        let(:expected_record_ids) { [ideas[0].id, ideas[2].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'total_votes' do
        let(:sort) { 'total_votes' }
        let(:expected_record_ids) { [ideas[2].id, ideas[1].id, ideas[0].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-total_votes' do
        let(:sort) { '-total_votes' }
        let(:expected_record_ids) { [ideas[0].id, ideas[1].id, ideas[2].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe 'total_baskets' do
        let(:sort) { 'total_baskets' }
        let(:expected_record_ids) { [ideas[2].id, ideas[0].id, ideas[1].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end

      describe '-total_baskets' do
        let(:sort) { '-total_baskets' }
        let(:expected_record_ids) { [ideas[1].id, ideas[0].id, ideas[2].id] }

        it 'returns the sorted records' do
          expect(result_record_ids).to eq expected_record_ids
        end
      end
    end

    describe 'comments_count' do
      let(:sort) { 'comments_count' }
      let(:expected_record_ids) { [ideas[0].id, ideas[1].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-comments_count' do
      let(:sort) { '-comments_count' }
      let(:expected_record_ids) { [ideas[2].id, ideas[1].id, ideas[0].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'official_feedbacks_count' do
      let(:sort) { 'official_feedbacks_count' }
      let(:expected_record_ids) { [ideas[1].id, ideas[0].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-official_feedbacks_count' do
      let(:sort) { '-official_feedbacks_count' }
      let(:expected_record_ids) { [ideas[2].id, ideas[0].id, ideas[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'budget' do
      let(:sort) { 'budget' }
      let(:expected_record_ids) { [ideas[2].id, ideas[1].id, ideas[0].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-budget' do
      let(:sort) { '-budget' }
      let(:expected_record_ids) { [ideas[0].id, ideas[1].id, ideas[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'agree_percent' do
      let(:common_ground_phase) { create(:common_ground_phase, :ongoing) }
      let(:phase_id) { common_ground_phase.id }
      let(:agreed) { create(:common_ground_input, phase: common_ground_phase) }
      let(:split) { create(:common_ground_input, phase: common_ground_phase) }
      let(:unreacted) { create(:common_ground_input, phase: common_ground_phase) }
      let(:ideas) { [unreacted, split, agreed] }

      before do
        create(:reaction, reactable: agreed, mode: 'up')
        create(:reaction, reactable: split, mode: 'up')
        create(:reaction, reactable: split, mode: 'down')
      end

      context 'when descending' do
        let(:sort) { 'agree_percent' }

        it 'puts the most agreed statements first' do
          expect(result_record_ids).to eq [agreed.id, split.id, unreacted.id]
        end
      end

      context 'when ascending' do
        let(:sort) { '-agree_percent' }

        it 'puts statements without reactions first' do
          expect(result_record_ids).to eq [unreacted.id, split.id, agreed.id]
        end
      end

      context 'when the user cannot see the phase results' do
        let(:common_ground_phase) { create(:common_ground_phase, :ongoing, project: create(:project, :draft)) }
        let(:sort) { 'agree_percent' }

        it 'returns no records' do
          expect(result_record_ids).to be_empty
        end
      end

      context 'when the phase is not a common ground phase' do
        let(:phase_id) { timeline_project.phases.first.id }
        let(:sort) { 'agree_percent' }

        it 'raises a 400 ApiError' do
          expect { result_record_ids }.to raise_error(ApiError) do |error|
            expect(error.status).to eq 400
          end
        end
      end

      context 'without a phase' do
        let(:phase_id) { nil }
        let(:sort) { '-agree_percent' }

        it 'raises a 400 ApiError' do
          expect { result_record_ids }.to raise_error(ApiError) do |error|
            expect(error.status).to eq 400
          end
        end
      end
    end
  end

  describe 'sort_events' do
    let(:events) do
      [Time.zone.today, (Time.zone.today - 1.day), (Time.zone.today + 2.months)].map do |start_at|
        create(:event, start_at: start_at, end_at: (Time.zone.today + 3.months))
      end
    end
    let(:result_record_ids) { service.sort_events(Event.where(id: events.map(&:id)), params).pluck(:id) }

    describe 'default behaviour' do
      let(:sort) { nil }
      let(:expected_record_ids) { [events[2].id, events[0].id, events[1].id] }

      it 'returns the records sorted by start_at' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'start_at' do
      let(:sort) { 'start_at' }
      let(:expected_record_ids) { [events[2].id, events[0].id, events[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-start_at' do
      let(:sort) { '-start_at' }
      let(:expected_record_ids) { [events[1].id, events[0].id, events[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'an unsupported sort parameter' do
      let(:sort) { "start_at; WAITFOR DELAY '00:00:07'" }

      it 'raises a 400 ApiError instead of a bare RuntimeError' do
        expect { result_record_ids }.to raise_error(ApiError) do |error|
          expect(error.status).to eq 400
        end
      end
    end
  end

  describe 'sort_activities' do
    let(:activities) do
      [Time.now, (Time.now - 2.minutes), (Time.now + 1.month)].map do |acted_at|
        create(:activity, acted_at: acted_at)
      end
    end
    let(:result_record_ids) { service.sort_activities(Activity.where(id: activities.map(&:id)), params).pluck(:id) }

    describe 'default behaviour' do
      let(:sort) { nil }
      let(:expected_record_ids) { [activities[1].id, activities[0].id, activities[2].id] }

      it 'returns the records sorted by -acted_at' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'acted_at' do
      let(:sort) { 'acted_at' }
      let(:expected_record_ids) { [activities[2].id, activities[0].id, activities[1].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe '-acted_at' do
      let(:sort) { '-acted_at' }
      let(:expected_record_ids) { [activities[1].id, activities[0].id, activities[2].id] }

      it 'returns the sorted records' do
        expect(result_record_ids).to eq expected_record_ids
      end
    end

    describe 'an unsupported sort parameter' do
      let(:sort) { 'nonsense' }

      it 'raises a 400 ApiError instead of a bare RuntimeError' do
        expect { result_record_ids }.to raise_error(ApiError) do |error|
          expect(error.status).to eq 400
        end
      end
    end
  end
end
