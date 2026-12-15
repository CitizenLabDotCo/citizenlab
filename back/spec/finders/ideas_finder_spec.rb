# frozen_string_literal: true

require 'rails_helper'

describe IdeasFinder do
  subject(:finder) { described_class.new(params, **options) }

  let_it_be(:timeline_project) { create(:project_with_phases) }
  let_it_be(:ideas) { create_list(:idea_with_topics, 5, project: timeline_project) }

  let(:params) { {} }
  let(:options) { {} }
  let(:result_record_ids) { finder.find_records.pluck(:id) }

  before_all { create(:idea_status_proposed) }

  context 'default scope' do
    it 'filters out non-ideation inputs' do
      Idea.destroy_all
      expected_input_ids = initialize_inputs_for_scope_filtering

      expect(result_record_ids).to match_array expected_input_ids
    end
  end

  context 'custom scope' do
    before { @scope = Idea }

    let(:options) { { scope: @scope } }

    it 'filters out non-ideation inputs' do
      Idea.destroy_all
      ideation_input_ids = initialize_inputs_for_scope_filtering
      @scope = @scope.where.not(id: ideation_input_ids.first)

      expect(result_record_ids).to match_array ideation_input_ids.drop(1)
    end
  end

  context 'when no params or options are received' do
    it 'returns all' do
      expect(finder.find_records.count).to eq Idea.count
    end
  end

  describe '#transitive_condition' do
    let!(:non_transitive_ids) { create_pair(:proposal).pluck(:id) }

    it 'returns transitive ideas' do
      params[:transitive] = true
      expect(result_record_ids).to match_array ideas.map(&:id)
    end

    it 'returns non-transitive ideas' do
      params[:transitive] = 'false'
      expect(result_record_ids).to match_array non_transitive_ids
    end

    it 'does not filter records' do
      params.delete(:transitive)
      expect(result_record_ids).to match_array ideas.map(&:id) + non_transitive_ids
    end
  end

  describe 'survey responses' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:survey_phase) { project.phases.first }
    let(:response_attributes) do
      { project: project, creation_phase: survey_phase, title_multiloc: {}, body_multiloc: {} }
    end
    let!(:responses) { create_list(:native_survey_response, 2, **response_attributes) }
    let(:params) { { phase: survey_phase.id, transitive: false } }
    let(:options) { { current_user: user, survey_responses: true } }

    before { create(:native_survey_response, **response_attributes, publication_status: 'draft') }

    context 'when the user moderates the project' do
      let(:user) { create(:project_moderator, projects: [project]) }

      it 'lists the submitted responses of the phase' do
        expect(result_record_ids).to match_array responses.map(&:id)
      end

      it 'leaves them out unless non-transitive inputs are asked for' do
        params.delete(:transitive)
        expect(result_record_ids).to be_empty
      end

      it 'leaves them out unless the caller opts in' do
        options.delete(:survey_responses)
        expect(result_record_ids).to be_empty
      end

      it 'searches their answers' do
        form = create(:custom_form, participation_context: survey_phase)
        field = create(:custom_field_text, resource: form)
        create(:custom_field_answer, answerable: responses.first, custom_field: field, value: 'More bicycle lanes')
        create(:custom_field_answer, answerable: responses.last, custom_field: field, value: 'Fewer cars')
        params[:search] = 'bicycle'

        expect(result_record_ids).to eq [responses.first.id]
      end
    end

    context 'when the user moderates another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      it 'lists none of them' do
        expect(result_record_ids).to be_empty
      end
    end

    context 'when the user is a resident who answered' do
      let(:user) { responses.first.author }

      it 'lists none of them' do
        expect(result_record_ids).to be_empty
      end
    end
  end

  describe '#projects_condition' do
    let(:project_ids) { [Project.first.id] }
    let(:expected_record_ids) { Idea.where(project_id: project_ids).pluck(:id) }

    before do
      params[:projects] = project_ids
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#project_condition' do
    let(:project_id) { Project.pick(:id) }
    let(:expected_record_ids) { Idea.where(project_id: project_id).pluck(:id) }

    before do
      params[:project] = project_id
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#basket_condition' do
    let(:idea_ids) { timeline_project.idea_ids.shuffle.take(2) }
    let(:basket) { create(:basket, idea_ids: idea_ids) }
    let(:params) { { basket_id: basket.id } }

    it 'filters ideas by basket' do
      expect(result_record_ids).to be_present
      expect(result_record_ids).to match_array idea_ids
    end

    context 'when the basket is empty' do
      let(:idea_ids) { [] }

      it 'returns no records' do
        expect(result_record_ids).to eq []
      end
    end
  end

  describe '#input_topics_condition' do
    let(:project) { create(:project) }
    let(:input_topic1) { create(:input_topic, project: project) }
    let(:input_topic2) { create(:input_topic, project: project) }
    let!(:idea1) { create(:idea, project: project, input_topics: [input_topic1]) }
    let!(:idea2) { create(:idea, project: project, input_topics: [input_topic1, input_topic2]) }
    let!(:idea3) { create(:idea, project: project, input_topics: [input_topic2]) }
    let(:input_topic_ids) { [input_topic1.id] }
    let(:expected_record_ids) { [idea1.id, idea2.id] }

    before do
      params[:input_topics] = input_topic_ids
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#phase_condition' do
    let(:phase_id) { Phase.pick(:id) }
    let(:expected_record_ids) { Idea.includes(:ideas_phases).where(ideas_phases: { phase_id: phase_id }).pluck(:id) }

    before do
      params[:phase] = phase_id
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end

    context 'when inputs belong to several phases' do
      let(:project) { create(:project_with_phases) }
      let(:phase) { project.phases.first }
      let(:other_phase) { project.phases.second }
      let(:phase_id) { phase.id }
      let!(:in_both_phases) { create(:idea, project: project, phases: [phase, other_phase]) }
      let!(:in_phase) { create(:idea, project: project, phases: [phase]) }

      before { create(:idea, project: project, phases: [other_phase]) }

      it 'returns each input of the phase once and leaves out the others' do
        expect(result_record_ids).to contain_exactly(in_both_phases.id, in_phase.id)
      end

      it 'combines with filters on other conditions' do
        params[:ideas] = [in_both_phases.id]
        expect(result_record_ids).to eq [in_both_phases.id]
      end
    end
  end

  describe '#agreements_condition' do
    let_it_be(:common_ground_phase) { create(:common_ground_phase) }
    let_it_be(:agreed) do
      create(:idea, project: common_ground_phase.project, phases: [common_ground_phase]).tap do |idea|
        create(:reaction, reactable: idea, mode: 'up')
      end
    end
    let_it_be(:disagreed) do
      create(:idea, project: common_ground_phase.project, phases: [common_ground_phase]).tap do |idea|
        create(:reaction, reactable: idea, mode: 'down')
      end
    end

    before { params[:agreements] = %w[agree] }

    it 'returns the statements in those buckets' do
      params[:phase] = common_ground_phase.id
      expect(result_record_ids).to eq [agreed.id]
    end

    it 'returns nothing without a common ground phase' do
      params[:phase] = timeline_project.phases.first.id
      expect(result_record_ids).to be_empty
    end
  end

  describe '#idea_status_condition' do
    let(:idea_status_id) { IdeaStatus.pick(:id) }
    let(:expected_record_ids) { Idea.where(idea_status_id: idea_status_id).pluck(:id) }

    before do
      params[:idea_status] = idea_status_id
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#channels_condition' do
    let!(:paper_idea) { create(:idea, project: timeline_project, channel: 'paper') }
    let!(:email_idea) { create(:idea, project: timeline_project, channel: 'email') }

    before do
      create(:idea, channel: 'paper')
      params[:channels] = %w[paper email]
    end

    context 'for a moderator of the project' do
      let(:options) { { current_user: create(:project_moderator, projects: [timeline_project]) } }

      it 'returns the moderated ideas given through one of the channels' do
        expect(result_record_ids).to contain_exactly(paper_idea.id, email_idea.id)
      end
    end

    context 'for a resident' do
      let(:options) { { current_user: create(:user) } }

      it 'returns nothing, as the channel is not public' do
        expect(result_record_ids).to be_empty
      end
    end
  end

  describe '#custom_field_answers_condition' do
    let(:project) { create(:project) }
    let(:form) { create(:custom_form, participation_context: project) }
    let(:select_field) { create(:custom_field_select, :with_options, resource: form, answers_visible_to: 'public') }
    let(:multiselect_field) { create(:custom_field_multiselect, :with_options, resource: form, answers_visible_to: 'public') }
    let(:private_field) { create(:custom_field_select, :with_options, resource: form) }
    let!(:idea1) { create(:idea, project: project) }
    let!(:idea2) { create(:idea, project: project) }
    let!(:idea3) { create(:idea, project: project) }

    before do
      create(:custom_field_answer, answerable: idea1, custom_field: select_field, value: 'option1')
      create(:custom_field_answer, answerable: idea2, custom_field: select_field, value: 'option1')
      create(:custom_field_answer, answerable: idea3, custom_field: select_field, value: 'option2')
      create(:custom_field_answer, answerable: idea1, custom_field: multiselect_field, value: %w[option1 option2])
      create(:custom_field_answer, answerable: idea2, custom_field: multiselect_field, value: %w[option1])
      create(:custom_field_answer, answerable: idea3, custom_field: private_field, value: 'option1')
    end

    it 'returns the ideas with one of the given answers' do
      params[:custom_field_answers] = { select_field.id => %w[option1] }
      expect(result_record_ids).to contain_exactly(idea1.id, idea2.id)
    end

    it 'matches any chosen option of a multiple choice answer' do
      params[:custom_field_answers] = { multiselect_field.id => %w[option2] }
      expect(result_record_ids).to eq [idea1.id]
    end

    it 'combines the answers of several fields' do
      params[:custom_field_answers] = { select_field.id => %w[option1], multiselect_field.id => %w[option2] }
      expect(result_record_ids).to eq [idea1.id]
    end

    it 'ignores fields whose answers are not public' do
      params[:custom_field_answers] = { private_field.id => %w[option1] }
      expect(result_record_ids).to match_array Idea.ids
    end

    it 'ignores fields of projects the user cannot see' do
      hidden_project = create(:private_admins_project)
      hidden_form = create(:custom_form, participation_context: hidden_project)
      hidden_field = create(:custom_field_select, :with_options, resource: hidden_form, answers_visible_to: 'public')
      create(:custom_field_answer, answerable: create(:idea, project: hidden_project), custom_field: hidden_field, value: 'option1')

      params[:custom_field_answers] = { hidden_field.id => %w[option1] }
      expect(result_record_ids).to match_array Idea.ids
    end
  end

  describe '#project_publication_status_condition' do
    let(:publication_status) { 'draft' }
    let(:expected_record_ids) do
      Idea.includes(project: :admin_publication)
        .where(projects: { admin_publications: { publication_status: publication_status } })
        .pluck(:id)
    end

    before do
      params[:project_publication_status] = publication_status
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#feedback_needed_condition' do
    let(:expected_record_ids) { Idea.feedback_needed.pluck(:id) }

    before do
      params[:feedback_needed] = true
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#official_feedback_condition' do
    let!(:idea_with_feedback) do
      create(:idea, project: timeline_project).tap { |idea| create(:official_feedback, idea: idea) }
    end

    context 'when true' do
      let(:params) { { official_feedback: 'true' } }

      it 'returns the ideas with an official update' do
        expect(result_record_ids).to eq [idea_with_feedback.id]
      end
    end

    context 'when false' do
      let(:params) { { official_feedback: 'false' } }

      it 'returns all ideas' do
        expect(result_record_ids).to include(idea_with_feedback.id, *ideas.map(&:id))
      end
    end
  end

  describe 'range filters' do
    let_it_be(:range_project) { create(:single_phase_ideation_project) }
    let_it_be(:early) { create(:idea, project: range_project, published_at: Time.zone.parse('2026-11-01 10:00')) }
    let_it_be(:middle) { create(:idea, project: range_project, published_at: Time.zone.parse('2026-11-15 23:30')) }
    let_it_be(:late) { create(:idea, project: range_project, published_at: Time.zone.parse('2026-12-01 08:00')) }

    # In prescreening: submitted, not yet published, so its date is the submission's.
    let_it_be(:screened) { create(:idea, project: range_project, publication_status: 'submitted') }

    before_all do
      early.update_columns(likes_count: 0, dislikes_count: 0, comments_count: 0)
      middle.update_columns(likes_count: 3, dislikes_count: 2, comments_count: 1)
      late.update_columns(likes_count: 10, dislikes_count: 0, comments_count: 4)
      screened.update_columns(published_at: nil, submitted_at: Time.zone.parse('2026-11-20 12:00'), likes_count: 0, dislikes_count: 0, comments_count: 0)
    end

    let(:params) { { project: range_project.id }.merge(range) }

    where(:range, :expected) do
      [
        [{ published_at_from: '2026-11-15' }, %i[middle screened late]],
        [{ published_at_to: '2026-11-15' }, %i[early middle]],
        [{ published_at_from: '2026-11-02', published_at_to: '2026-11-30' }, %i[middle screened]],
        [{ published_at_from: '2026-11-21' }, %i[late]],
        [{ published_at_to: '2026-11-20' }, %i[early middle screened]],
        [{ published_at_from: '2026-11-15T23:30:00' }, %i[middle screened late]],
        [{ published_at_to: '2026-11-15T23:30:00' }, %i[early]],
        [{ published_after: '2026-11-20T12:00:00' }, %i[screened late]],
        [{ published_after: '2026-11-20T12:00:01' }, %i[late]],
        [{ published_at_from: 'not a date' }, %i[early middle screened late]],
        [{ published_at_to: '' }, %i[early middle screened late]],
        [{ reactions_from: '5' }, %i[middle late]],
        [{ reactions_to: 5 }, %i[early middle screened]],
        [{ reactions_from: 1, reactions_to: 9 }, %i[middle]],
        [{ comments_from: '1' }, %i[middle late]],
        [{ comments_to: '0' }, %i[early screened]],
        [{ comments_from: 'many' }, %i[early middle screened late]],
        # Malformed values from a hand-made URL set no bound, or clamp to the column's range.
        [{ published_at_from: ['2026-11-15'] }, %i[early middle screened late]],
        [{ published_at_to: { a: '2026-11-15' } }, %i[early middle screened late]],
        [{ published_after: ['x'] }, %i[early middle screened late]],
        [{ commented_after: ['x'] }, %i[early middle screened late]],
        [{ published_at_from: '2026-99-99' }, %i[early middle screened late]],
        [{ reactions_from: ['5'] }, %i[early middle screened late]],
        [{ reactions_from: '99999999999999999999' }, %i[]],
        [{ reactions_to: '99999999999999999999' }, %i[early middle screened late]],
        [{ comments_to: '-99999999999999999999' }, %i[]]
      ]
    end

    with_them do
      it 'keeps the inputs in the range, bounds included' do
        expect(result_record_ids).to match_array(expected.map { |name| send(name).id })
      end
    end
  end

  describe '#search_condition' do
    let(:first_idea_title) { Idea.first.title_multiloc['en'] }
    let(:expected_record_ids) { Idea.search_by_all(first_idea_title).pluck(:id) }

    before do
      params[:search] = first_idea_title
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#bounding_box_condition' do
    let(:bounding_box) { '[51.208758,3.224363,50.000667,5.715281]' }
    let(:expected_record_ids) { Idea.with_bounding_box(bounding_box).pluck(:id) }

    before do
      params[:bounding_box] = bounding_box
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#filter_trending_condition' do
    let(:expected_record_ids) { TrendingIdeaService.new.filter_trending(Idea.all).pluck(:id) }

    before do
      params[:filter_trending] = true
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#author_condition' do
    let(:author_id) { User.first.id }
    let(:expected_record_ids) { Idea.where(author_id: author_id).pluck(:id) }

    before do
      params[:author] = author_id
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#added_by_participants_condition' do
    let(:project) { create(:project) }
    let(:moderator) { create(:project_moderator, projects: [project]) }
    let(:options) { { current_user: moderator } }
    let!(:participant_input) { create(:idea, project: project) }
    let!(:anonymous_input) { create(:idea, project: project, anonymous: true) }
    let!(:deleted_author_input) { create(:idea, project: project).tap { |idea| idea.update_column(:author_id, nil) } }
    let!(:admin_input) { create(:idea, project: project, author: create(:admin)) }
    let!(:moderator_input) { create(:idea, project: project, author: moderator) }

    before do
      params[:added_by_participants] = true
      create(:idea)
    end

    it 'returns the inputs of participants, including those without an author' do
      expect(result_record_ids).to contain_exactly(participant_input.id, anonymous_input.id, deleted_author_input.id)
    end

    it 'leaves out the inputs of admins and moderators' do
      expect(result_record_ids).not_to include(admin_input.id, moderator_input.id)
    end

    context 'without a current user' do
      let(:options) { {} }

      it 'returns no records' do
        expect(result_record_ids).to be_empty
      end
    end
  end

  describe '#publication_status_condition' do
    let(:publication_status) { 'draft' }
    let(:expected_record_ids) { Idea.where(publication_status: publication_status).pluck(:id) }

    before do
      params[:publication_status] = publication_status
    end

    it 'returns the correct records' do
      expect(result_record_ids).to match_array expected_record_ids
    end
  end

  describe '#filter_can_moderate_condition' do
    let(:user_role_service) { finder.send(:user_role_service) }
    let(:can_moderate) { true }

    before do
      params[:filter_can_moderate] = can_moderate
      create(:idea)
    end

    context 'without current user and can_moderate is true' do
      it 'returns an empty array' do
        expect(result_record_ids).to eq []
      end
    end

    context 'without current user and can_moderate is false' do
      let(:can_moderate) { false }

      it 'returns all ideas' do
        expect(result_record_ids).to match_array Idea.ids
      end
    end

    context 'with current user and can_moderate is true' do
      let(:user) { create(:user) }
      let(:options) { { current_user: user, survey_responses: true } }
      let(:moderatable_project) { create(:single_phase_ideation_project) }
      let(:moderatable_projects) { Project.where(id: moderatable_project.id) }
      let!(:idea1) { create(:idea, project: moderatable_project) }

      before do
        allow(user_role_service).to receive(
          :moderatable_projects
        ).with(
          user
        ).and_return moderatable_projects

        create(:idea)
      end

      it 'returns the correct records' do
        expect(user_role_service).to receive(:moderatable_projects)
        expect(result_record_ids).to eq [idea1.id]
      end
    end

    context 'with current user and can_moderate is false' do
      let(:user) { create(:user) }
      let(:options) { { current_user: user, survey_responses: true } }
      let(:can_moderate) { false }

      it 'returns all ideas' do
        expect(result_record_ids).to match_array Idea.ids
      end
    end
  end

  def initialize_inputs_for_scope_filtering
    timeline_project = create(:project)
    ideation_phase = create(:phase, project: timeline_project, start_at: 1.month.ago, end_at: 1.day.ago)
    voting_phase = create(:budgeting_phase, project: timeline_project, start_at: ideation_phase.end_at, end_at: 1.day.from_now)
    survey_phase = create(:native_survey_phase, project: timeline_project, start_at: 2.days.from_now, end_at: 1.month.from_now)

    create(:idea, project: timeline_project, phases: [survey_phase], creation_phase: survey_phase)

    [
      create(:idea, project: timeline_project, phases: [ideation_phase]).id,
      create(:idea, project: timeline_project, phases: [voting_phase]).id,
      create(:idea, project: timeline_project).id,
      create(:proposal).id
    ]
  end
end
