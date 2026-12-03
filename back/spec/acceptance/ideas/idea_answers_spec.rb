# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Survey response answers' do
  explanation 'Managers correct the answers of a submitted survey response. Every change is kept in its history.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
  end

  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:pet_field) { create(:custom_field_select, :with_options, resource: form, key: 'pet') }
  let!(:comment_field) { create(:custom_field_text, resource: form, key: 'comment') }
  let!(:location_field) { create(:custom_field_point, resource: form, key: 'location') }
  let(:respondent) { create(:user) }
  let(:channel) { 'paper' }
  let!(:survey_response) do
    create(
      :native_survey_response,
      project: project,
      creation_phase: phase,
      author: respondent,
      channel: channel,
      custom_field_answers: [
        build(:custom_field_answer, custom_field: pet_field, value: 'option1'),
        build(:custom_field_answer, custom_field: comment_field, value: 'Nice park')
      ]
    )
  end
  let(:idea_id) { survey_response.id }
  let(:user) { create(:admin) }

  def stored_answers
    CustomFieldValuesTransitionService.new.custom_field_values(survey_response.reload)
  end

  patch 'web_api/v1/ideas/:idea_id/answers' do
    parameter :answers, 'The new answers, by question key. null clears an answer; questions left out keep theirs.', required: true
    parameter :reason, 'Why the answers were changed. Shown in the history.'

    let(:answers) { { pet: 'option2', comment: nil } }
    let(:reason) { 'Respondent called to correct it' }

    example_request 'Change the answers of a survey response' do
      assert_status 200
      expect(stored_answers).to eq('pet' => 'option2')
      expect(response_data.dig(:attributes, :edited_by_manager_at)).to be_present

      edit = IdeaAnswerEdit.find_by!(idea: survey_response)
      expect(edit.user).to eq user
      expect(edit.reason).to eq 'Respondent called to correct it'
      expect(edit.answer_changes).to eq [
        { 'key' => 'pet', 'old' => 'option1', 'new' => 'option2' },
        { 'key' => 'comment', 'old' => 'Nice park', 'new' => nil }
      ]
    end

    example 'The survey results show the new answers', document: false do
      results_for_pet = lambda do
        results = Surveys::ResultsGenerator.new(phase).generate_results[:results]
        results.find { it[:customFieldId] == pet_field.id }[:answers].to_h { [it[:answer], it[:count]] }
      end
      expect(results_for_pet.call).to include('option1' => 1, 'option2' => 0)

      do_request

      expect(results_for_pet.call).to include('option1' => 0, 'option2' => 1)
    end

    example 'The respondent is not notified', document: false do
      expect { do_request }
        .to not_have_enqueued_job(LogActivityJob)
        .and(not_change(Activity, :count))
        .and(not_change(Notification, :count))
        .and(not_change(EmailCampaigns::Delivery, :count))
      assert_status 200
    end

    context 'with the answers it already has' do
      let(:answers) { { pet: 'option1' } }

      example_request 'Saving the same answers records nothing', document: false do
        assert_status 200
        expect(IdeaAnswerEdit.count).to eq 0
        expect(survey_response.reload.edited_by_manager_at).to be_nil
      end
    end

    context 'with a question that cannot be edited' do
      let(:answers) { { location: { type: 'Point', coordinates: [4.3, 50.8] } } }

      example_request '[error] Change an answer that cannot be edited', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :answers, 0)).to include(error: 'not_editable', keys: ['location'])
        expect(stored_answers).to eq('pet' => 'option1', 'comment' => 'Nice park')
      end
    end

    context 'with an option the question does not have' do
      let(:answers) { { pet: 'unicorn' } }

      example_request '[error] Choose an option the question does not have', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :answers, 0, :error)).to eq 'invalid'
        expect(stored_answers).to eq('pet' => 'option1', 'comment' => 'Nice park')
      end
    end

    context 'when moderating the project' do
      let(:user) { create(:project_moderator, projects: [project]) }

      example_request 'Change the answers as a project moderator' do
        assert_status 200
        expect(stored_answers).to eq('pet' => 'option2')
      end
    end

    context 'on a response submitted online' do
      let(:channel) { 'online' }

      example_request '[error] Change the answers of a response submitted online' do
        assert_status 401
        expect(stored_answers).to eq('pet' => 'option1', 'comment' => 'Nice park')
        expect(IdeaAnswerEdit.count).to eq 0
      end
    end

    context 'on a response taken by phone' do
      let(:channel) { 'phone' }

      example_request 'Change the answers of a response taken by phone', document: false do
        assert_status 200
        expect(stored_answers).to eq('pet' => 'option2')
      end
    end

    context 'when moderating another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] Change the answers of a response in a project one does not moderate' do
        assert_status 401
        expect(stored_answers).to eq('pet' => 'option1', 'comment' => 'Nice park')
      end
    end

    context 'when the respondent' do
      let(:user) { respondent }

      example_request '[error] Change one\'s own submitted answers' do
        assert_status 401
        expect(stored_answers).to eq('pet' => 'option1', 'comment' => 'Nice park')
      end
    end

    context 'when a resident' do
      let(:user) { create(:user) }

      example_request '[error] Change the answers of someone else\'s response' do
        assert_status 401
      end
    end
  end

  get 'web_api/v1/ideas/:idea_id/answers/edits' do
    before do
      editor = create(:admin, first_name: 'Ada', last_name: 'Lovelace')
      IdeaAnswerEditService.new(survey_response, editor).update!({ 'pet' => 'option2' }, reason: 'Typo')
      travel 1.minute
      IdeaAnswerEditService.new(survey_response, editor).update!({ 'comment' => 'Nicer park' })
    end

    example_request 'List the changes made to a survey response, newest first' do
      assert_status 200
      expect(response_data.size).to eq 2
      expect(response_data.pluck(:type)).to all(eq 'answer_edit')
      expect(response_data.map { it.dig(:attributes, :changes) }).to eq [
        [{ key: 'comment', old: 'Nice park', new: 'Nicer park' }],
        [{ key: 'pet', old: 'option1', new: 'option2' }]
      ]
      expect(response_data.map { it.dig(:attributes, :reason) }).to eq [nil, 'Typo']
      expect(response_data.dig(0, :attributes, :user_name)).to eq 'Ada Lovelace'
    end

    context 'on a response submitted online' do
      let(:channel) { 'online' }

      example_request 'List the changes made before to a response submitted online', document: false do
        assert_status 200
        expect(response_data.size).to eq 2
      end
    end

    context 'when moderating another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] List the changes of a response in a project one does not moderate' do
        assert_status 401
      end
    end

    context 'when the respondent' do
      let(:user) { respondent }

      example_request '[error] List the changes made to one\'s own response' do
        assert_status 401
      end
    end
  end

  describe 'when the response is deleted' do
    let(:user) { create(:admin) }

    before do
      IdeaAnswerEditService.new(survey_response, user).update!({ 'pet' => 'option2' }, reason: 'Typo')
    end

    shared_examples 'removes the edit history' do |description|
      example description, document: false do
        expect { do_request }.to change(IdeaAnswerEdit, :count).from(1).to(0)
        assert_status 200
      end
    end

    shared_examples 'keeps the edit history in the bin' do |description|
      example description, document: false do
        expect { do_request }.not_to change(IdeaAnswerEdit, :count)
        assert_status 200
      end
    end

    delete 'web_api/v1/ideas/:id' do
      let(:id) { survey_response.id }

      include_examples 'keeps the edit history in the bin', 'The edit history stays with a response in the bin'
    end

    delete 'web_api/v1/ideas/bulk_destroy' do
      parameter :ids, 'The ids of the inputs to delete.', required: true

      let(:ids) { [survey_response.id] }

      include_examples 'keeps the edit history in the bin', 'The edit history stays with responses moved to the bin in bulk'
    end

    delete 'web_api/v1/ideas/bulk_destroy_permanently' do
      parameter :ids, 'The ids of the deleted inputs to delete for good.', required: true

      let!(:binned) { survey_response.tap { |response| response.move_to_bin!(user) } }
      let(:ids) { [binned.id] }

      include_examples 'removes the edit history', 'The edit history goes with a response deleted for good'
    end

    delete 'web_api/v1/phases/:id/inputs' do
      let(:id) { phase.id }

      include_examples 'removes the edit history', 'The edit history goes with all the inputs of a phase'
    end
  end
end
