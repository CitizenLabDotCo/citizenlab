# frozen_string_literal: true

require 'rails_helper'
require './spec/services/surveys/shared/survey_setup'

# NOTE: These tests only test the addition of logic to the results from the parent class

RSpec.describe Surveys::ResultsWithLogicGenerator do
  include_context 'survey_setup'

  let(:generator) { described_class.new survey_phase }

  describe 'generate_result_for_field' do
    it 'is not implemented and returns an error' do
      expect { generator.generate_result_for_field('12345') }.to raise_error(NotImplementedError)
    end
  end

  describe '#generate_results' do
    before do
      reset_survey_logic!
    end

    def hidden_ids(results)
      results.select { |r| r[:hidden] == true }.pluck(:customFieldId)
    end

    it 'adds no logic when the survey has none' do
      results = generator.generate_results[:results]

      expect(results.pluck(:logic).compact).to be_empty
      expect(results[result_index(select_field)][:multilocs][:answer]['la']).not_to have_key(:id)
    end

    it 'gives questions no logic of their own' do
      store_field_logic(page_field, { 'jumps' => [jump(linear_scale_field, :eq, 2, goto: mid_page_field2)] })

      results = generator.generate_results[:results]

      expect(results.reject { |r| r[:inputType] == 'page' }.pluck(:logic).compact).to be_empty
    end

    it 'gives option ids next to the option keys, as conditions list option ids' do
      store_field_logic(page_field, { 'next' => last_page_field.id })

      multilocs = generator.generate_results[:results][result_index(select_field)][:multilocs][:answer]

      expect(multilocs['la'][:id]).to eq select_field.options[0].id
      expect(multilocs['ny'][:id]).to eq select_field.options[1].id
    end

    it 'gives statement ids next to the statement keys of a matrix, as conditions name statements by id' do
      scales = generator.generate_results[:results][result_index(matrix_linear_scale_field)][:linear_scales]
      expect(scales.values).to all(satisfy { |scale| !scale.key?(:id) })

      store_field_logic(page_field, { 'next' => last_page_field.id })
      scales = described_class.new(survey_phase).generate_results[:results][result_index(matrix_linear_scale_field)][:linear_scales]

      matrix_linear_scale_field.matrix_statements.each do |statement|
        expect(scales[statement.key][:id]).to eq statement.id
      end
    end

    it 'gives a domicile option its id next to its key, the area id or "outside"' do
      store_field_logic(page_field, { 'next' => last_page_field.id })

      multilocs = generator.send(:get_option_multilocs, domicile_user_custom_field)

      expect(multilocs.transform_values { |multiloc| multiloc[:id] }).to eq(
        domicile_user_custom_field.options.to_h { |option| [option.answer_key, option.id] }
      )
    end

    describe 'next page' do
      it 'gives where the page leads by default' do
        store_field_logic(page_field, { 'next' => last_page_field.id })

        page_result = generator.generate_results[:results][result_index(page_field)]

        expect(page_result[:inputType]).to eq 'page'
        expect(page_result[:logic]).to eq({
          jumps: [],
          next: { goto: 'end', numQuestionsSkipped: 14 }
        })
      end

      it 'has no next page for a page that goes on to the following page' do
        store_field_logic(page_field, { 'next' => last_page_field.id })

        page_result = generator.generate_results[:results][result_index(mid_page_field1)]

        expect(page_result[:logic]).to eq({ jumps: [], next: nil })
      end

      it 'hides what the next page skips when it is filtered on' do
        store_field_logic(page_field, { 'next' => mid_page_field2.id })

        results = generator.generate_results(logic_ids: ["#{page_field.id}:next"])[:results]

        expect(hidden_ids(results)).to eq(
          [mid_page_field1.id, select_field.id, multiselect_image_field.id, unanswered_text_field.id]
        )
      end
    end

    describe 'jumps' do
      it 'gives the jumps of a page in order, with their conditions and where they lead' do
        store_field_logic(mid_page_field1, { 'next' => last_page_field.id })
        store_field_logic(page_field, { 'jumps' => [
          jump(linear_scale_field, :eq, 2, goto: mid_page_field2),
          jump(linear_scale_field, :absent, goto: last_page_field)
        ] })

        results = generator.generate_results[:results]

        expect(results[result_index(page_field)][:logic]).to eq({
          jumps: [
            {
              when: { 'field' => linear_scale_field.id, 'op' => 'eq', 'value' => 2 },
              goto: mid_page_field2.id, nextPageNumber: 3, numQuestionsSkipped: 3
            },
            {
              when: { 'field' => linear_scale_field.id, 'op' => 'absent' },
              goto: 'end', numQuestionsSkipped: 14
            }
          ],
          next: nil
        })
        expect(results[result_index(mid_page_field1)][:logic]).to eq({
          jumps: [],
          next: { goto: 'end', numQuestionsSkipped: 11 }
        })
        expect(results.pluck(:totalResponseCount)).to eq(
          [27, 27, 27, 27, 27, 17, 17, 17, 17, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
        )
      end

      it 'counts the responses that saw each question' do
        store_field_logic(page_field, { 'jumps' => [
          jump(linear_scale_field, :eq, 3, goto: mid_page_field2),
          jump(linear_scale_field, :eq, 4, goto: last_page_field)
        ] })

        results = generator.generate_results[:results]

        expect(results.pluck(:totalResponseCount)).to eq(
          [27, 27, 27, 27, 27, 18, 18, 18, 18, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26]
        )
      end

      it 'keeps the condition values of number and option jumps as stored' do
        option_id = select_field.options.first.id
        store_field_logic(mid_page_field1, { 'jumps' => [jump(select_field, :one_of, [option_id], goto: last_page_field)] })
        store_field_logic(mid_page_field2, { 'jumps' => [jump(number_field, :lt, 18.5, goto: last_page_field)] })

        results = generator.generate_results[:results]

        expect(results[result_index(mid_page_field1)][:logic][:jumps].pluck(:when)).to eq(
          [{ 'field' => select_field.id, 'op' => 'one_of', 'value' => [option_id] }]
        )
        expect(results[result_index(mid_page_field2)][:logic][:jumps].pluck(:when)).to eq(
          [{ 'field' => number_field.id, 'op' => 'lt', 'value' => 18.5 }]
        )
      end

      it 'counts a jump to an earlier page as one to the end, as it is stored' do
        store_field_logic(mid_page_field1, { 'jumps' => [
          jump(select_field, :one_of, [select_field.options.second.id], goto: page_field)
        ] })

        jumps = generator.generate_results[:results][result_index(mid_page_field1)][:logic][:jumps]

        expect(jumps.first.slice(:goto, :nextPageNumber, :numQuestionsSkipped)).to eq(
          { goto: 'end', numQuestionsSkipped: 11 }
        )
      end

      it 'hides what a jump skips when it is filtered on' do
        store_field_logic(page_field, { 'jumps' => [
          jump(linear_scale_field, :eq, 2, goto: last_page_field),
          jump(linear_scale_field, :eq, 3, goto: mid_page_field2)
        ] })

        results = generator.generate_results(logic_ids: ["#{page_field.id}:1"])[:results]

        expect(hidden_ids(results)).to eq(
          [mid_page_field1.id, select_field.id, multiselect_image_field.id, unanswered_text_field.id]
        )
      end

      it 'hides what the jumps of other pages skip' do
        store_field_logic(mid_page_field1, { 'jumps' => [
          jump(select_field, :one_of, [select_field.options.first.id], goto: last_page_field)
        ] })

        results = generator.generate_results(logic_ids: ["#{mid_page_field1.id}:0"])[:results]

        expect(hidden_ids(results)).to eq(
          [
            mid_page_field2.id, file_upload_field.id, shapefile_upload_field.id, point_field.id, line_field.id,
            polygon_field.id, number_field.id, ranking_field.id, matrix_linear_scale_field.id, rating_field.id,
            sentiment_linear_scale_field.id, multipoint_field.id
          ]
        )
      end

      it 'ignores filters that are not a jump or next page of the survey' do
        store_field_logic(page_field, { 'next' => mid_page_field2.id })

        results = generator.generate_results(logic_ids: [page_field.id, "#{page_field.id}:0", 'unknown:next'])[:results]

        expect(hidden_ids(results)).to be_empty
      end
    end
  end

  # Test the private methods that use logic in results
  describe '#seen_field_responses' do
    # NOTE: We define new data here, so we are not always using the same survey structure

    # Set-up custom form
    let_it_be(:new_survey) { create(:native_survey_phase) }
    let_it_be(:new_form) { create(:custom_form, participation_context: new_survey) }
    let_it_be(:page1) { create(:custom_field_page, resource: new_form) }
    let_it_be(:page1_select) do
      create(
        :custom_field_select,
        resource: new_form,
        options: [
          create(:custom_field_option, key: 'first'),
          create(:custom_field_option, key: 'second')
        ]
      )
    end
    let_it_be(:page2) { create(:custom_field_page, resource: new_form) }
    let_it_be(:page2_linear_scale) { create(:custom_field_linear_scale, resource: new_form, maximum: 5) }
    let_it_be(:page3) { create(:custom_field_page, resource: new_form) }
    let_it_be(:page3_text) { create(:custom_field, resource: new_form) }
    let_it_be(:page4) { create(:custom_field_page, resource: new_form) }
    let_it_be(:page4_text) { create(:custom_field, resource: new_form) }
    let_it_be(:page5) { create(:custom_field_page, resource: new_form) }

    # Add some responses that will influence logic
    let_it_be(:response1) do
      create(:native_survey_response, project: new_survey.project, creation_phase: new_survey, custom_field_answers: [
        build(:custom_field_answer, custom_field: page1_select, value: 'first'),
        build(:custom_field_answer, custom_field: page2_linear_scale, value: 1)
      ])
    end
    let_it_be(:response2) do
      create(:native_survey_response, project: new_survey.project, creation_phase: new_survey, custom_field_answers: [
        build(:custom_field_answer, custom_field: page1_select, value: 'second'),
        build(:custom_field_answer, custom_field: page2_linear_scale, value: 1)
      ])
    end
    let_it_be(:response3) do
      create(:native_survey_response, project: new_survey.project, creation_phase: new_survey, custom_field_answers: [
        build(:custom_field_answer, custom_field: page1_select, value: 'first'),
        build(:custom_field_answer, custom_field: page2_linear_scale, value: 2)
      ])
    end

    let(:generator) { described_class.new new_survey }

    it 'identifies which fields were seen per response when no logic' do
      responses = generator.send(:seen_field_responses)
      expect(responses.count).to eq 9
      expect(responses).to match({
        page1.id => contain_exactly(response1.id, response2.id, response3.id),
        page1_select.id => contain_exactly(response1.id, response2.id, response3.id),
        page2.id => contain_exactly(response1.id, response2.id, response3.id),
        page2_linear_scale.id => contain_exactly(response1.id, response2.id, response3.id),
        page3.id => contain_exactly(response1.id, response2.id, response3.id),
        page3_text.id => contain_exactly(response1.id, response2.id, response3.id),
        page4.id => contain_exactly(response1.id, response2.id, response3.id),
        page4_text.id => contain_exactly(response1.id, response2.id, response3.id),
        page5.id => contain_exactly(response1.id, response2.id, response3.id)
      })
    end

    it 'identifies which fields were seen per response when there is select logic' do
      store_field_logic(page1, { 'jumps' => [
        jump(page1_select, :one_of, [page1_select.options.first.id], goto: page5)
      ] })

      responses = generator.send(:seen_field_responses)
      expect(responses.count).to eq 9
      expect(responses).to match({
        page1.id => contain_exactly(response1.id, response2.id, response3.id),
        page1_select.id => contain_exactly(response1.id, response2.id, response3.id),
        page2.id => contain_exactly(response2.id),
        page2_linear_scale.id => contain_exactly(response2.id),
        page3.id => contain_exactly(response2.id),
        page3_text.id => contain_exactly(response2.id),
        page4.id => contain_exactly(response2.id),
        page4_text.id => contain_exactly(response2.id),
        page5.id => contain_exactly(response1.id, response2.id, response3.id)
      })
    end

    it 'identifies which fields were seen per response when there is linear scale logic' do
      store_field_logic(page2, { 'jumps' => [
        jump(page2_linear_scale, :eq, 1, goto: page4)
      ] })

      responses = generator.send(:seen_field_responses)
      expect(responses.count).to eq 9
      expect(responses).to match({
        page1.id => contain_exactly(response1.id, response2.id, response3.id),
        page1_select.id => contain_exactly(response1.id, response2.id, response3.id),
        page2.id => contain_exactly(response1.id, response2.id, response3.id),
        page2_linear_scale.id => contain_exactly(response1.id, response2.id, response3.id),
        page3.id => contain_exactly(response3.id),
        page3_text.id => contain_exactly(response3.id),
        page4.id => contain_exactly(response1.id, response2.id, response3.id),
        page4_text.id => contain_exactly(response1.id, response2.id, response3.id),
        page5.id => contain_exactly(response1.id, response2.id, response3.id)
      })
    end

    it 'identifies which fields were seen per response when there are multiple logic rules' do
      store_field_logic(page1, { 'jumps' => [
        jump(page1_select, :one_of, [page1_select.options.last.id], goto: page4)
      ] })
      store_field_logic(page2, { 'jumps' => [
        jump(page2_linear_scale, :present, goto: page5)
      ] })

      # NOTE: For this test some fields are not seen at all so the fields do not appear in the object
      responses = generator.send(:seen_field_responses)
      expect(responses.count).to eq 7
      expect(responses).to match({
        page1.id => contain_exactly(response1.id, response2.id, response3.id),
        page1_select.id => contain_exactly(response1.id, response2.id, response3.id),
        page2.id => contain_exactly(response1.id, response3.id),
        page2_linear_scale.id => contain_exactly(response1.id, response3.id),
        page4.id => contain_exactly(response2.id),
        page4_text.id => contain_exactly(response2.id),
        page5.id => contain_exactly(response1.id, response2.id, response3.id)
      })
    end

    it 'counts a question or page with a display condition only for the responses it was shown to' do
      store_field_logic(page3_text, { 'display' => { 'field' => page1_select.id, 'op' => 'one_of', 'value' => [page1_select.options.last.id] } })
      store_field_logic(page4, { 'display' => { 'field' => page2_linear_scale.id, 'op' => 'one_of', 'value' => [1] } })

      responses = generator.send(:seen_field_responses)
      expect(responses).to match({
        page1.id => contain_exactly(response1.id, response2.id, response3.id),
        page1_select.id => contain_exactly(response1.id, response2.id, response3.id),
        page2.id => contain_exactly(response1.id, response2.id, response3.id),
        page2_linear_scale.id => contain_exactly(response1.id, response2.id, response3.id),
        page3.id => contain_exactly(response1.id, response2.id, response3.id),
        page3_text.id => contain_exactly(response2.id),
        page4.id => contain_exactly(response1.id, response2.id),
        page4_text.id => contain_exactly(response1.id, response2.id),
        page5.id => contain_exactly(response1.id, response2.id, response3.id)
      })
    end

    it 'gives the number of responses that were shown a question as its total' do
      store_field_logic(page3_text, { 'display' => { 'field' => page1_select.id, 'op' => 'one_of', 'value' => [page1_select.options.last.id] } })

      result = Surveys::ResultsGenerator.new(new_survey).generate_result_for_field(page3_text.id)
      expect(result[:totalResponseCount]).to eq 1
    end

    it 'marks the questions and pages that are shown for some answers' do
      store_field_logic(page3_text, { 'display' => { 'field' => page1_select.id, 'op' => 'one_of', 'value' => [page1_select.options.last.id] } })
      store_field_logic(page4, { 'display' => { 'field' => page2_linear_scale.id, 'op' => 'present' } })

      marked = generator.generate_results[:results].select { |result| result[:shownForSomeAnswers] }
      expect(marked.pluck(:customFieldId)).to contain_exactly(page3_text.id, page4.id)
    end
  end

  describe '#add_logic_to_results' do
    # Only the attributes the logic uses. Ids that would be uuids are readable names here.
    def result(id, input_type, logic: nil)
      result = { customFieldId: id, inputType: input_type, hidden: false }
      result[:logic] = logic if logic
      result
    end

    def to(page_id)
      { when: { 'field' => 'ANY', 'op' => 'present' }, goto: page_id }
    end

    let(:results_without_logic) do
      [
        result('PAGE_1', 'page', logic: { jumps: [to('PAGE_3'), to('PAGE_2'), to('PAGE_4')], next: nil }),
        result('SELECT_1', 'select'),
        result('PAGE_2', 'page', logic: {
          jumps: [to('PAGE_3'), to('PAGE_4'), to('PAGE_5')],
          next: { goto: 'PAGE_5' }
        }),
        result('TEXT_FIELD_1', 'text'),
        result('LINEAR_SCALE_1', 'linear_scale'),
        result('MULTISELECT_1', 'multiselect'),
        result('PAGE_3', 'page', logic: { jumps: [], next: nil }),
        result('SELECT_2', 'select'),
        result('TEXT_3', 'text'),
        result('PAGE_4', 'page', logic: { jumps: [], next: nil }),
        result('TEXT_4', 'text'),
        result('PAGE_5', 'page')
      ]
    end

    def add_logic(logic_ids = [])
      generator.send(:add_question_numbers_to_results, results_without_logic)
      generator.send(:add_logic_to_results, results_without_logic, logic_ids)
    end

    def hidden_ids(logic_ids)
      add_logic(logic_ids).select { |r| r[:hidden] }.pluck(:customFieldId)
    end

    it 'adds where each jump leads' do
      jumps = add_logic[0][:logic][:jumps]

      expect(jumps.map { |j| j.slice(:nextPageNumber, :numQuestionsSkipped) }).to eq [
        { nextPageNumber: 3, numQuestionsSkipped: 3 },
        { nextPageNumber: 2, numQuestionsSkipped: 0 },
        { nextPageNumber: 4, numQuestionsSkipped: 5 }
      ]
    end

    it 'adds where the next page leads' do
      expect(add_logic[2][:logic][:next]).to eq({ goto: 'PAGE_5', nextPageNumber: 5, numQuestionsSkipped: 3 })
    end

    it "doesn't change its input" do
      add_logic
      expect(results_without_logic[0][:logic][:jumps].first).to eq to('PAGE_3')
    end

    context 'when filtering by logic_ids' do
      it 'flags no fields as hidden if no logic IDs are provided' do
        expect(add_logic.pluck(:hidden)).to all(be false)
      end

      it 'hides what a next page skips' do
        expect(hidden_ids(['PAGE_2:next'])).to eq %w[PAGE_3 SELECT_2 TEXT_3 PAGE_4 TEXT_4]
      end

      it 'hides what jumps skip' do
        expect(hidden_ids(%w[PAGE_1:0 PAGE_1:2])).to eq(
          %w[PAGE_2 TEXT_FIELD_1 LINEAR_SCALE_1 MULTISELECT_1 PAGE_3 SELECT_2 TEXT_3]
        )
        expect(hidden_ids(%w[PAGE_2:0])).to eq []
        expect(hidden_ids(%w[PAGE_2:0 PAGE_2:1])).to eq %w[PAGE_3 SELECT_2 TEXT_3]
        expect(hidden_ids(%w[PAGE_2:0 PAGE_2:2])).to eq %w[PAGE_3 SELECT_2 TEXT_3 PAGE_4 TEXT_4]
      end

      it 'hides what a mix of jumps and next pages skip' do
        expect(hidden_ids(%w[PAGE_1:0 PAGE_1:2 PAGE_2:next PAGE_2:1])).to eq(
          %w[PAGE_2 TEXT_FIELD_1 LINEAR_SCALE_1 MULTISELECT_1 PAGE_3 SELECT_2 TEXT_3 PAGE_4 TEXT_4]
        )
      end

      it 'ignores the ids of the old format' do
        expect(hidden_ids(%w[PAGE_2 SELECT_1_OPTION_1])).to eq []
      end
    end
  end
end
