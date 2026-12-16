# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

# totalResponseCount counts the responses that saw a question, worked out by
# replaying the survey logic on each response.
resource 'Phases' do
  explanation 'Survey results of a phase with survey logic.'

  before do
    header 'Content-Type', 'application/json'
    admin_header_token
  end

  get 'web_api/v1/phases/:id/survey_results' do
    parameter :filter_logic_ids, 'Array of jumps ("<page id>:<index>") and next pages ("<page id>:next") whose skipped questions are flagged as hidden', required: false

    let(:project) { create(:project_with_active_native_survey_phase) }
    let(:phase) { project.phases.first }
    let(:id) { phase.id }
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page1) { create(:custom_field_page, resource: custom_form, key: 'page1') }
    let!(:select_field) do
      create(:custom_field_select, resource: custom_form, key: 'select_field').tap do |field|
        %w[cat dog bird].each { |key| create(:custom_field_option, custom_field: field, key: key) }
      end
    end
    let!(:scale_field) { create(:custom_field_linear_scale, resource: custom_form, key: 'scale_field', maximum: 5) }
    let!(:page2) { create(:custom_field_page, resource: custom_form, key: 'page2') }
    let!(:page2_question) { create(:custom_field_text, resource: custom_form, key: 'page2_question') }
    let!(:page3) { create(:custom_field_page, resource: custom_form, key: 'page3') }
    let!(:page3_question) { create(:custom_field_text, resource: custom_form, key: 'page3_question') }
    let!(:form_end) { create(:custom_field_form_end_page, resource: custom_form) }

    let(:cat) { select_field.options.find_by(key: 'cat') }
    let(:dog) { select_field.options.find_by(key: 'dog') }

    def respond(publication_status: 'published', **answers)
      create(
        :idea,
        project: project,
        creation_phase: phase,
        phases: [phase],
        publication_status: publication_status,
        custom_field_answers: answers.map do |key, value|
          build(:custom_field_answer, key: key.to_s, value: value, custom_field: custom_form.custom_fields.find_by(key: key.to_s))
        end
      )
    end

    def result_for(field)
      response_data.dig(:attributes, :results).find { |result| result[:customFieldId] == field.id }
    end

    def seen_counts
      [select_field, page2_question, page3_question].map { |field| result_for(field)[:totalResponseCount] }
    end

    example 'Counts a question as seen only by the responses whose path reaches it' do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [dog.id], goto: 'end'), jump(select_field, :one_of, [cat.id], goto: page3)] })
      respond(select_field: 'cat', page3_question: 'a')
      respond(select_field: 'dog')
      respond(select_field: 'bird', page2_question: 'b', page3_question: 'c')

      do_request

      assert_status 200
      expect(response_data.dig(:attributes, :totalSubmissions)).to eq 3
      expect(seen_counts).to eq [3, 1, 2]
    end

    example 'Counts a question after a rating question as seen only by the responses whose rating does not skip it' do
      rating_field = create(:custom_field_rating, resource: custom_form, key: 'rating_field', maximum: 5, required: false)
      rating_field.insert_at(1)
      store_field_logic(page1, { 'jumps' => [jump(rating_field, :one_of, [5], goto: 'end'), jump(rating_field, :one_of, [1], goto: page3)] })
      respond(rating_field: 1, page3_question: 'a')
      respond(rating_field: 5)
      respond(rating_field: 3, page2_question: 'b', page3_question: 'c')

      do_request

      assert_status 200
      expect([rating_field, page2_question, page3_question].map { |field| result_for(field)[:totalResponseCount] }).to eq [3, 1, 2]
    end

    example 'Applies the page default when no jump of the page matches', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')], 'next' => page3.id })
      respond(select_field: 'dog', page3_question: 'c')

      do_request

      assert_status 200
      expect(seen_counts).to eq [1, 0, 1]
      expect(result_for(page1)[:logic][:next]).to eq({ goto: page3.id, nextPageNumber: 3, numQuestionsSkipped: 1 })
    end

    example 'Applies the page default when the page has no jumps', document: false do
      store_field_logic(page1, { 'next' => page3.id })
      respond(select_field: 'dog', page2_question: 'stored anyway', page3_question: 'c')

      do_request

      assert_status 200
      expect(seen_counts).to eq [1, 0, 1]
      expect(result_for(page2_question)).to include(questionResponseCount: 0, textResponses: [])
      expect(result_for(page1)[:logic][:next]).to eq({ goto: page3.id, nextPageNumber: 3, numQuestionsSkipped: 1 })
    end

    example 'Follows the first matching jump of a legacy multiselect', document: false do
      multiselect_field = create(:custom_field_multiselect, resource: custom_form, key: 'multiselect_field').tap do |field|
        %w[cat dog cow].each { |key| create(:custom_field_option, custom_field: field, key: key) }
        field.insert_at(1)
      end
      options = multiselect_field.options.index_by(&:key)
      # The builder can no longer create multiselect logic
      store_logic(custom_form, page1.id => { 'jumps' => [
        jump(multiselect_field, :contains_any, [options['dog'].id], goto: 'end'),
        jump(multiselect_field, :contains_other_than, [options['cat'].id, options['dog'].id], goto: page3),
        jump(multiselect_field, :contains_any, [options['cat'].id], goto: page2)
      ] })
      respond(multiselect_field: %w[cat])
      respond(multiselect_field: %w[cat cow])
      respond(multiselect_field: %w[dog cow])
      respond(multiselect_field: %w[cow])

      do_request

      assert_status 200
      expect([multiselect_field, page2_question, page3_question].map { |field| result_for(field)[:totalResponseCount] }).to eq [4, 1, 3]
    end

    example 'Lets a matching jump override the page default', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: page2)], 'next' => page3.id })
      respond(select_field: 'cat')

      do_request

      assert_status 200
      expect(seen_counts).to eq [1, 1, 1]
    end

    example 'Follows the first matching jump of the page', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end'), jump(scale_field, :one_of, [1], goto: page3)] })
      respond(select_field: 'cat', scale_field: 2)
      respond(select_field: 'cat', scale_field: 1)
      respond(select_field: 'dog', scale_field: 1)

      do_request

      assert_status 200
      expect(seen_counts).to eq [3, 0, 1]
    end

    example 'Applies the jumps on any other answer and on no answer of a select', document: false do
      store_field_logic(page1, { 'jumps' => [
        jump(select_field, :none_of, [cat.id], goto: 'end'),
        jump(select_field, :absent, goto: page3),
        jump(select_field, :one_of, [cat.id], goto: page2)
      ] })
      respond(select_field: 'cat')
      respond(select_field: 'dog')
      respond(scale_field: 3)

      do_request

      assert_status 200
      expect(seen_counts).to eq [3, 1, 2]
    end

    example 'Applies the jump on any other answer to an answer whose option was deleted', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :none_of, [cat.id], goto: 'end'), jump(select_field, :one_of, [cat.id], goto: page3)] })
      respond(select_field: 'deleted_option')

      do_request

      assert_status 200
      expect(seen_counts).to eq [1, 0, 0]
    end

    example 'Applies the jump on any other answer of a linear scale also to a value above the maximum', document: false do
      store_field_logic(page1, { 'jumps' => [jump(scale_field, :none_of, [1], goto: 'end'), jump(scale_field, :one_of, [1], goto: page2)] })
      respond(scale_field: 3)
      respond(scale_field: 7)

      do_request

      assert_status 200
      expect(seen_counts).to eq [2, 0, 0]
    end

    example 'Applies the jump on no answer to an empty answer, like the respondent form', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :absent, goto: 'end'), jump(select_field, :present, goto: page3)] })
      respond(select_field: '')

      do_request

      assert_status 200
      expect(seen_counts).to eq [1, 0, 0]
    end

    example 'Ignores the jumps on a disabled question', document: false do
      select_field.update!(enabled: false)
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')] })
      respond(select_field: 'cat')

      do_request

      assert_status 200
      expect(result_for(select_field)).to be_nil
      expect([page2_question, page3_question].map { |field| result_for(field)[:totalResponseCount] }).to eq [1, 1]
    end

    example 'Leaves draft responses out of the counts', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')] })
      respond(select_field: 'dog')
      respond(select_field: 'dog', publication_status: 'draft')

      do_request

      assert_status 200
      expect(response_data.dig(:attributes, :totalSubmissions)).to eq 1
      expect(seen_counts).to eq [1, 1, 1]
    end

    example 'Leaves out the stored answers of questions the logic skipped', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')] })
      respond(select_field: 'cat', page2_question: 'stored anyway')

      do_request

      assert_status 200
      expect(result_for(page2_question)).to include(totalResponseCount: 0, questionResponseCount: 0, textResponses: [])
    end

    example 'Counts every response as seen by every question without logic', document: false do
      respond(select_field: 'cat')
      respond(page3_question: 'c')

      do_request

      assert_status 200
      expect(seen_counts).to eq [2, 2, 2]
    end

    example 'Describes the jumps and next page of each page', document: false do
      store_field_logic(page2, { 'next' => 'end' })
      store_field_logic(page1, { 'jumps' => [
        jump(select_field, :none_of, [cat.id], goto: 'end'),
        jump(scale_field, :one_of, [5], goto: page3)
      ] })
      respond(select_field: 'cat')

      do_request

      assert_status 200
      expect(result_for(page1)[:logic]).to eq({
        jumps: [
          { when: { all: [{ field: select_field.id, op: 'none_of', value: [cat.id] }] }, goto: 'end', numQuestionsSkipped: 2 },
          { when: { all: [{ field: scale_field.id, op: 'one_of', value: [5] }] }, goto: page3.id, nextPageNumber: 3, numQuestionsSkipped: 1 }
        ],
        next: nil
      })
      expect(result_for(page2)[:logic]).to eq({ jumps: [], next: { goto: 'end', numQuestionsSkipped: 1 } })
      expect(result_for(select_field)).not_to have_key(:logic)
      expect(result_for(select_field)[:multilocs][:answer][:cat][:id]).to eq cat.id
    end

    example 'Flags the questions skipped by the given jumps and next pages as hidden', document: false do
      store_field_logic(page2, { 'next' => 'end' })
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: page3)] })
      respond(select_field: 'cat')

      do_request(filter_logic_ids: ["#{page1.id}:0"])
      assert_status 200
      expect(result_for(page2_question)[:hidden]).to be true
      expect(result_for(page2)[:hidden]).to be true
      expect(result_for(page3_question)[:hidden]).to be false

      do_request(filter_logic_ids: ["#{page2.id}:next"])
      expect(result_for(page2_question)[:hidden]).to be false
      expect(result_for(page3_question)[:hidden]).to be true
      expect(result_for(page3)[:hidden]).to be true
    end

    context 'when user fields are asked in the form' do
      let!(:user_field) { create(:custom_field_select, :for_registration, :with_options, key: 'user_select_field', enabled: true) }

      before do
        Permissions::PermissionsUpdateService.new.update_all_permissions if phase.permissions.empty?
        permission = phase.permissions.find_by(action: 'posting_idea')
        permission.update!(permitted_by: 'users', user_fields_in_form: true, custom_fields_behavior: 'custom', user_data_collection: 'all_data')
        create(:permissions_custom_field, custom_field: user_field, permission: permission)
      end

      example 'Counts the user fields as seen by responses that jump to the end', document: false do
        store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')] })
        respond(select_field: 'cat')
        respond(select_field: 'dog')

        do_request

        assert_status 200
        user_result = response_data.dig(:attributes, :results).find { |result| result[:customFieldId] == user_field.id }
        expect(user_result[:totalResponseCount]).to eq 2
        expect(seen_counts).to eq [2, 1, 1]
      end

      example 'Describes a jump to the end as going to the end, skipping the survey questions only', document: false do
        store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')] })
        respond(select_field: 'cat')

        do_request(filter_logic_ids: ["#{page1.id}:0"])

        assert_status 200
        expect(result_for(page1)[:logic][:jumps].first.except(:when)).to eq({ goto: 'end', numQuestionsSkipped: 2 })
        user_result = response_data.dig(:attributes, :results).find { |result| result[:customFieldId] == user_field.id }
        expect(user_result[:hidden]).to be false
        expect([page2_question, page3_question].map { |field| result_for(field)[:hidden] }).to eq [true, true]
      end
    end
  end
end
