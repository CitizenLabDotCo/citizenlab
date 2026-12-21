# frozen_string_literal: true

require 'rails_helper'

describe BulkImportIdeas::Exporters::LogicInstructionGenerator do
  let(:project) { create(:project) }
  let(:phase) { create(:native_survey_phase, project: project, with_permissions: true) }
  let(:custom_form) { create(:custom_form, participation_context: phase) }

  let!(:page1) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'First page' }) }
  let!(:select_field) do
    field = create(:custom_field_select, resource: custom_form, key: 'select_field', title_multiloc: { 'en' => 'Favourite colour' })
    field.options.create!(key: 'red', title_multiloc: { 'en' => 'Red' })
    field.options.create!(key: 'blue', title_multiloc: { 'en' => 'Blue' })
    field
  end
  let!(:page2) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'Second page' }) }
  let!(:text_field) { create(:custom_field_text, resource: custom_form, title_multiloc: { 'en' => 'Why?' }) }
  let!(:end_page) { create(:custom_field_form_end_page, resource: custom_form) }

  let(:printable_fields) { IdeaCustomFieldsService.new(custom_form).printable_fields }
  let(:all_fields) { IdeaCustomFieldsService.new(custom_form).all_fields }
  let(:generator) { described_class.new(printable_fields, all_fields, 'en') }

  describe '#field_title' do
    it 'prefixes page titles with section labels' do
      expect(generator.field_title(page1, 'First page')).to eq 'Section A: First page'
      expect(generator.field_title(page2, 'Second page')).to eq 'Section B: Second page'
    end

    it 'returns just the section label when the page has no title' do
      page1.update!(title_multiloc: { 'en' => '' })
      generator = described_class.new(printable_fields, all_fields, 'en')

      expect(generator.field_title(page1, '')).to eq 'Section A'
    end

    it 'returns the default title for non-page fields' do
      expect(generator.field_title(select_field, 'Favourite colour')).to eq 'Favourite colour'
    end
  end

  describe '#option_title' do
    it 'prefixes option titles with letters for single-select fields' do
      options = select_field.options
      expect(generator.option_title(select_field, options[0], 0)).to eq 'A) Red'
      expect(generator.option_title(select_field, options[1], 1)).to eq 'B) Blue'
    end

    it 'prefixes option titles with letters for multi-select fields' do
      multiselect = create(:custom_field_multiselect, resource: custom_form, key: 'multi', title_multiloc: { 'en' => 'Multi' })
      opt1 = multiselect.options.create!(key: 'opt1', title_multiloc: { 'en' => 'Option 1' })
      opt2 = multiselect.options.create!(key: 'opt2', title_multiloc: { 'en' => 'Option 2' })

      gen = described_class.new(
        IdeaCustomFieldsService.new(custom_form).printable_fields,
        IdeaCustomFieldsService.new(custom_form).all_fields,
        'en'
      )

      expect(gen.option_title(multiselect, opt1, 0)).to eq 'A) Option 1'
      expect(gen.option_title(multiselect, opt2, 1)).to eq 'B) Option 2'
    end

    it 'uses the title in another language when the option has none in this one' do
      option = select_field.options.first
      option.update!(title_multiloc: { 'fr-FR' => 'Rouge' })
      expect(generator.option_title(select_field, option, 0)).to eq 'A) Rouge'
    end
  end

  describe 'labels beyond Z' do
    using RSpec::Parameterized::TableSyntax

    where(:index, :label) do
      25  | 'Z'
      26  | 'AA'
      51  | 'AZ'
      52  | 'BA'
      701 | 'ZZ'
      702 | 'AAA'
    end

    with_them do
      it 'labels the option' do
        option = select_field.options.first

        expect(generator.option_title(select_field, option, index)).to eq "#{label}) Red"
      end
    end

    it 'labels sections after the 26th page with two letters' do
      pages = Array.new(25) do
        create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'Extra page' }).tap do |page|
          page.insert_at(end_page.reload.ordering)
        end
      end

      expect(generator.field_title(pages[23], 'Extra page')).to eq 'Section Z: Extra page'
      expect(generator.field_title(pages[24], 'Extra page')).to eq 'Section AA: Extra page'
    end
  end

  describe '#attach_logic_instructions' do
    context 'page-level logic pointing to another page' do
      before do
        store_field_logic(page1, { 'next' => page2.id })
      end

      it 'generates a "go to section" instruction' do
        gen = described_class.new(printable_fields, all_fields, 'en')
        fields = build_field_hashes
        gen.attach_logic_instructions(fields)

        last_field_on_page1 = fields.find { |f| f[:id] == select_field.id }
        expect(last_field_on_page1[:logic_instructions]).to include 'Go to <strong>Section B</strong> next.'
      end
    end

    context 'page-level logic pointing to end page' do
      before do
        store_field_logic(page1, { 'next' => 'end' })
      end

      it 'generates a "no further questions" instruction' do
        gen = described_class.new(printable_fields, all_fields, 'en')
        fields = build_field_hashes
        gen.attach_logic_instructions(fields)

        last_field_on_page1 = fields.find { |f| f[:id] == select_field.id }
        expect(last_field_on_page1[:logic_instructions]).to eq '<em>You <strong>do not</strong> need to answer any further questions.</em>'
      end
    end

    context 'jumps on a question' do
      before do
        store_field_logic(page1, { 'jumps' => [
          jump(select_field, :one_of, [select_field.options.second.id], goto: 'end'),
          jump(select_field, :one_of, [select_field.options.first.id], goto: page2)
        ] })
      end

      it 'generates "if answered" instructions for each jump' do
        gen = described_class.new(printable_fields, all_fields, 'en')
        fields = build_field_hashes
        gen.attach_logic_instructions(fields)

        last_field_on_page1 = fields.find { |f| f[:id] == select_field.id }
        instructions = last_field_on_page1[:logic_instructions]
        expect(instructions).to include 'If you answered <strong>A</strong> for Question 1, go to <strong>Section B</strong> next.'
        expect(instructions).to include 'If you answered <strong>B</strong> for Question 1, you <strong>do not</strong> need to answer any further questions.'
      end
    end

    context 'multiple questions with logic on the same page' do
      let!(:second_select_field) do
        field = create(:custom_field_select, resource: custom_form, key: 'second_select', title_multiloc: { 'en' => 'Favourite animal' })
        field.options.create!(key: 'cat', title_multiloc: { 'en' => 'Cat' })
        field.options.create!(key: 'dog', title_multiloc: { 'en' => 'Dog' })
        # Move it between select_field and page2
        field.insert_at(select_field.ordering + 1)
        field
      end

      before do
        store_field_logic(page1, { 'jumps' => [
          jump(second_select_field, :one_of, [second_select_field.options.second.id], goto: 'end'),
          jump(select_field, :one_of, [select_field.options.first.id], goto: page2)
        ] })
      end

      def page1_instructions
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)
        fields.find { |f| f[:id] == second_select_field.id }[:logic_instructions].split('<br>')
      end

      it 'puts the instructions of both questions on the last field of the page, in the order respondents follow them, as both can apply' do
        expect(page1_instructions).to eq [
          '<em>Follow only the first of these instructions that applies to you.</em>',
          '<em>If you answered <strong>B</strong> for Question 2, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered <strong>A</strong> for Question 1, go to <strong>Section B</strong> next.</em>'
        ]
      end

      it 'keeps the question order without saying which applies first when they go to the same place' do
        store_field_logic(page1, { 'jumps' => [
          jump(second_select_field, :one_of, [second_select_field.options.second.id], goto: page2),
          jump(select_field, :one_of, [select_field.options.first.id], goto: page2)
        ] })

        expect(page1_instructions).to eq [
          '<em>If you answered <strong>A</strong> for Question 1, go to <strong>Section B</strong> next.</em>',
          '<em>If you answered <strong>B</strong> for Question 2, go to <strong>Section B</strong> next.</em>'
        ]
      end
    end

    context 'jumps that are not about an option' do
      let!(:scale_field) do
        create(:custom_field_linear_scale, resource: custom_form, title_multiloc: { 'en' => 'How much?' }, maximum: 5).tap do |field|
          field.insert_at(select_field.ordering + 1)
        end
      end

      before do
        store_logic(custom_form, page1.id => { 'jumps' => [
          jump(select_field, :none_of, [select_field.options.first.id], goto: 'end'),
          jump(select_field, :absent, goto: 'end'),
          jump(scale_field, :one_of, [1], goto: 'end'),
          jump(select_field, :one_of, [select_field.options.first.id], goto: page2)
        ] })
      end

      it 'describes a jump on any other answer for each option it covers, on no answer and on a linear scale value, in the order respondents follow them' do
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)

        instructions = fields.find { |f| f[:id] == scale_field.id }[:logic_instructions]
        expect(instructions.split('<br>')).to eq [
          '<em>Follow only the first of these instructions that applies to you.</em>',
          '<em>If you answered <strong>B</strong> for Question 1, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you did not answer Question 1, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered <strong>1</strong> for Question 2, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered <strong>A</strong> for Question 1, go to <strong>Section B</strong> next.</em>'
        ]
      end

      def page1_instructions
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)
        fields.find { |f| f[:id] == scale_field.id }[:logic_instructions].split('<br>')
      end

      it 'puts the page default after the jumps, starting with "Otherwise", as respondents follow it only when no jump applies' do
        store_logic(custom_form, page1.id => page1.reload.logic.merge('next' => page2.id))

        expect(page1_instructions.size).to eq 6
        expect(page1_instructions.last).to eq '<em>Otherwise, go to <strong>Section B</strong> next.</em>'
      end

      it 'says "Otherwise" before a page default that ends the survey' do
        store_logic(custom_form, page1.id => page1.reload.logic.merge('next' => 'end'))

        expect(page1_instructions.last).to eq '<em>Otherwise, you <strong>do not</strong> need to answer any further questions.</em>'
      end
    end

    context 'answers that go to the same place' do
      let!(:page3) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'Third page' }).tap { |page| page.insert_at(end_page.ordering) } }
      let!(:scale_field) do
        create(:custom_field_linear_scale, resource: custom_form, title_multiloc: { 'en' => 'How much?' }, maximum: 5).tap do |field|
          field.insert_at(select_field.ordering + 1)
        end
      end
      let!(:sports) do
        create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' }).tap do |field|
          field.insert_at(scale_field.ordering + 1)
        end
      end

      def page1_instructions
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)
        fields.find { |f| f[:id] == sports.id }[:logic_instructions].split('<br>')
      end

      it 'puts the answers of a question that go to the same place on one line' do
        red, blue = select_field.options.order(:ordering)
        store_field_logic(page1, { 'jumps' => [
          jump(select_field, :one_of, [blue.id], goto: page3),
          jump(select_field, :one_of, [red.id], goto: page3),
          jump(select_field, :absent, goto: page3),
          jump(scale_field, :one_of, [5], goto: page3),
          jump(scale_field, :one_of, [4], goto: page3),
          jump(sports, :contains_any, sports.options.map(&:id), goto: page3)
        ] })

        expect(page1_instructions).to eq [
          '<em>If your answer to Question 1 was one of: <strong>A, B</strong>, go to <strong>Section C</strong> next.</em>',
          '<em>If you did not answer Question 1, go to <strong>Section C</strong> next.</em>',
          '<em>If your answer to Question 2 was one of: <strong>4, 5</strong>, go to <strong>Section C</strong> next.</em>',
          '<em>If you ticked at least one of <strong>A, B</strong> for Question 3, go to <strong>Section C</strong> next.</em>'
        ]
      end

      it 'only joins lines next to each other when the order respondents follow them matters' do
        red, blue = select_field.options.order(:ordering)
        store_field_logic(page1, { 'jumps' => [
          jump(select_field, :one_of, [red.id], goto: page3),
          jump(scale_field, :one_of, [1], goto: page2),
          jump(select_field, :one_of, [blue.id], goto: page3),
          jump(scale_field, :one_of, [5], goto: 'end'),
          jump(scale_field, :one_of, [4], goto: 'end')
        ] })

        expect(page1_instructions).to eq [
          '<em>Follow only the first of these instructions that applies to you.</em>',
          '<em>If you answered <strong>A</strong> for Question 1, go to <strong>Section C</strong> next.</em>',
          '<em>If you answered <strong>1</strong> for Question 2, go to <strong>Section B</strong> next.</em>',
          '<em>If you answered <strong>B</strong> for Question 1, go to <strong>Section C</strong> next.</em>',
          '<em>If your answer to Question 2 was one of: <strong>4, 5</strong>, you <strong>do not</strong> need to answer any further questions.</em>'
        ]
      end
    end

    context 'jumps on a sentiment question' do
      let!(:sentiment_field) do
        create(:custom_field_sentiment_linear_scale, resource: custom_form, title_multiloc: { 'en' => 'How do you feel?' }).tap do |field|
          field.insert_at(select_field.ordering + 1)
        end
      end

      before do
        store_logic(custom_form, page1.id => { 'jumps' => [
          jump(sentiment_field, :one_of, [1], goto: 'end'),
          jump(sentiment_field, :one_of, [5], goto: page2)
        ] })
      end

      it 'describes a jump on a value by its number, which the printed question asks for' do
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)

        instructions = fields.find { |f| f[:id] == sentiment_field.id }[:logic_instructions]
        expect(instructions.split('<br>')).to eq [
          '<em>If you answered <strong>1</strong> for Question 2, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered <strong>5</strong> for Question 2, go to <strong>Section B</strong> next.</em>'
        ]
      end
    end

    context 'jumps on a number question' do
      let!(:number_field) do
        create(:custom_field_number, resource: custom_form, title_multiloc: { 'en' => 'How old are you?' }).tap do |field|
          field.insert_at(select_field.ordering + 1)
        end
      end

      def number_instructions
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)
        fields.find { |f| f[:id] == number_field.id }[:logic_instructions].split('<br>')
      end

      it 'describes each jump in the order respondents follow them, after saying the first that matches applies' do
        store_logic(custom_form, page1.id => { 'jumps' => [
          jump(number_field, :lt, 18, goto: page2),
          jump(number_field, :lte, 64.5, goto: 'end'),
          jump(number_field, :gt, 99.0, goto: page2),
          jump(number_field, :gte, -1, goto: page2),
          jump(number_field, :eq, 0, goto: 'end'),
          jump(number_field, :present, goto: page2),
          jump(number_field, :absent, goto: 'end')
        ] })

        expect(number_instructions).to eq [
          '<em>For Question 2, follow only the first of these instructions that matches your answer.</em>',
          '<em>If your answer to Question 2 was less than <strong>18</strong>, go to <strong>Section B</strong> next.</em>',
          '<em>If your answer to Question 2 was <strong>64.5</strong> or less, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If your answer to Question 2 was more than <strong>99</strong>, go to <strong>Section B</strong> next.</em>',
          '<em>If your answer to Question 2 was <strong>-1</strong> or more, go to <strong>Section B</strong> next.</em>',
          '<em>If your answer to Question 2 was exactly <strong>0</strong>, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered Question 2, go to <strong>Section B</strong> next.</em>',
          '<em>If you did not answer Question 2, you <strong>do not</strong> need to answer any further questions.</em>'
        ]
      end

      it 'describes a single jump without saying which one applies first' do
        store_logic(custom_form, page1.id => { 'jumps' => [jump(number_field, :gte, 65, goto: 'end')] })

        expect(number_instructions).to eq [
          '<em>If your answer to Question 2 was <strong>65</strong> or more, you <strong>do not</strong> need to answer any further questions.</em>'
        ]
      end
    end

    context 'rules on several conditions' do
      let(:red) { select_field.options.first }
      let(:blue) { select_field.options.second }
      let!(:number_field) do
        create(:custom_field_number, resource: custom_form, title_multiloc: { 'en' => 'How old are you?' }).tap do |field|
          field.insert_at(select_field.ordering + 1)
        end
      end

      def page_instructions
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)
        fields.find { |f| f[:id] == number_field.id }[:logic_instructions].split('<br>')
      end

      it "describes each rule of the page with its conditions, in the order respondents follow them, then the page's default" do
        store_logic(custom_form, page1.id => {
          'jumps' => [
            { 'when' => { 'all' => [logic_condition(select_field, :one_of, [red.id]), logic_condition(number_field, :gte, 18)] }, 'goto' => 'end' },
            { 'when' => { 'any' => [logic_condition(select_field, :none_of, [red.id, blue.id]), logic_condition(number_field, :absent)] }, 'goto' => page2.id },
            jump(select_field, :one_of, [blue.id], goto: page2)
          ],
          'next' => page2.id
        })

        expect(page_instructions).to eq [
          '<em>Follow only the first of these instructions that applies to you.</em>',
          '<em>If <strong>all</strong> of these apply to you, you <strong>do not</strong> need to answer any further questions:</em>',
          '&bull; <em>You answered <strong>A</strong> for Question 1.</em>',
          '&bull; <em>Your answer to Question 2 was <strong>18</strong> or more.</em>',
          '<em>If <strong>at least one</strong> of these applies to you, go to <strong>Section B</strong> next:</em>',
          '&bull; <em>You answered Question 1, but with none of: <strong>A, B</strong>.</em>',
          '&bull; <em>You <strong>did not</strong> answer Question 2.</em>',
          '<em>If you answered <strong>B</strong> for Question 1, go to <strong>Section B</strong> next.</em>',
          '<em>Otherwise, go to <strong>Section B</strong> next.</em>'
        ]
      end

      it 'describes a rule on one condition in one sentence' do
        sports = create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' })
        sports.insert_at(number_field.ordering + 1)
        options = sports.options.order(:ordering)
        several = { 'when' => { 'all' => [logic_condition(select_field, :present), logic_condition(number_field, :present)] }, 'goto' => 'end' }
        sentences = {
          logic_condition(select_field, :none_of, [red.id]) => 'If you answered Question 1, but <strong>not</strong> with <strong>A</strong>, go to <strong>Section B</strong> next.',
          logic_condition(select_field, :one_of, [red.id, blue.id]) => 'If your answer to Question 1 was one of: <strong>A, B</strong>, go to <strong>Section B</strong> next.',
          logic_condition(select_field, :present) => 'If you answered Question 1, go to <strong>Section B</strong> next.',
          logic_condition(number_field, :absent) => 'If you did not answer Question 2, go to <strong>Section B</strong> next.',
          logic_condition(number_field, :lt, 18) => 'If your answer to Question 2 was less than <strong>18</strong>, go to <strong>Section B</strong> next.',
          logic_condition(sports, :contains_any, options.map(&:id)) => 'If you ticked at least one of <strong>A, B</strong> for Question 3, go to <strong>Section B</strong> next.',
          logic_condition(sports, :contains_other_than, [options.first.id]) => 'If, for Question 3, you ticked something other than <strong>A</strong>, go to <strong>Section B</strong> next.',
          logic_condition(sports, :none_of, options.map(&:id)) => 'If you answered Question 3, but ticked none of: <strong>A, B</strong>, go to <strong>Section B</strong> next.'
        }

        sentences.each do |condition, sentence|
          store_logic(custom_form, page1.id => { 'jumps' => [several, { 'when' => { 'any' => [condition] }, 'goto' => page2.id }] })
          pf = IdeaCustomFieldsService.new(custom_form).printable_fields
          gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
          fields = build_field_hashes_from(pf)
          gen.attach_logic_instructions(fields)

          expect(fields.find { |f| f[:id] == sports.id }[:logic_instructions].split('<br>').last).to eq "<em>#{sentence}</em>"
        end
      end

      it 'leaves out a rule with a condition it cannot describe' do
        store_logic(custom_form, page1.id => { 'jumps' => [
          { 'when' => { 'all' => [logic_condition(select_field, :present), logic_condition(number_field, :present)] }, 'goto' => 'end' },
          { 'when' => { 'any' => [{ 'field' => select_field.id, 'op' => 'gt', 'value' => 1 }, logic_condition(number_field, :absent)] }, 'goto' => page2.id }
        ] })

        expect(page_instructions).to eq [
          '<em>If <strong>all</strong> of these apply to you, you <strong>do not</strong> need to answer any further questions:</em>',
          '&bull; <em>You answered Question 1.</em>',
          '&bull; <em>You answered Question 2.</em>'
        ]
      end
    end

    context 'jumps on a matrix question' do
      let!(:matrix) do
        create(:custom_field_matrix_linear_scale, resource: custom_form).tap { |field| field.insert_at(select_field.ordering + 1) }
      end
      let(:animals) { matrix.matrix_statements.first }
      let(:bicycles) { matrix.matrix_statements.last }

      def matrix_instructions
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)
        fields.find { |f| f[:id] == matrix.id }[:logic_instructions].split('<br>')
      end

      it 'describes each jump on a statement in the order respondents follow them, with the column label or number' do
        store_logic(custom_form, page1.id => { 'jumps' => [
          statement_jump(animals, :one_of, [1], goto: 'end'),
          statement_jump(bicycles, :none_of, [3, 5], goto: page2),
          statement_jump(bicycles, :absent, goto: 'end')
        ] })

        expect(matrix_instructions).to eq [
          '<em>For Question 2, follow only the first of these instructions that matches your answer.</em>',
          '<em>If you answered <strong>Strongly disagree</strong> for “We should send more animals into space” in Question 2, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered “We should ride our bicycles more often” in Question 2, but with none of: <strong>3, Strongly agree</strong>, go to <strong>Section B</strong> next.</em>',
          '<em>If you did not answer “We should ride our bicycles more often” in Question 2, you <strong>do not</strong> need to answer any further questions.</em>'
        ]
      end

      it 'says which applies first when one statement is not answered and another is' do
        store_logic(custom_form, page1.id => { 'jumps' => [
          statement_jump(animals, :absent, goto: 'end'),
          statement_jump(bicycles, :one_of, [1], goto: page2)
        ] })

        expect(matrix_instructions).to eq [
          '<em>For Question 2, follow only the first of these instructions that matches your answer.</em>',
          '<em>If you did not answer “We should send more animals into space” in Question 2, you <strong>do not</strong> need to answer any further questions.</em>',
          '<em>If you answered <strong>Strongly disagree</strong> for “We should ride our bicycles more often” in Question 2, go to <strong>Section B</strong> next.</em>'
        ]
      end

      it 'lists the columns of a jump on several of them' do
        store_logic(custom_form, page1.id => { 'jumps' => [statement_jump(animals, :one_of, [1, 2], goto: page2)] })

        expect(matrix_instructions).to eq [
          '<em>If your answer to “We should send more animals into space” in Question 2 was one of: <strong>Strongly disagree, 2</strong>, go to <strong>Section B</strong> next.</em>'
        ]
      end

      it 'escapes the statement' do
        animals.update!(title_multiloc: { 'en' => 'Cats & dogs' })
        store_logic(custom_form, page1.id => { 'jumps' => [statement_jump(animals, :present, goto: page2)] })

        expect(matrix_instructions).to eq [
          '<em>If you answered “Cats &amp; dogs” in Question 2, go to <strong>Section B</strong> next.</em>'
        ]
      end
    end

    %i[custom_field_multiselect custom_field_multiselect_image].each do |factory|
      context "jumps on an option of a #{factory} question" do
        let!(:multiselect) do
          create(factory, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' }).tap do |field|
            field.insert_at(select_field.ordering + 1)
          end
        end

        it 'says the option was ticked' do
          options = multiselect.options.order(:ordering)
          store_logic(custom_form, page1.id => { 'jumps' => [
            jump(multiselect, :contains_any, [options.first.id], goto: page2),
            jump(multiselect, :contains_any, [options.second.id], goto: 'end')
          ] })
          pf = IdeaCustomFieldsService.new(custom_form).printable_fields
          gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
          fields = build_field_hashes_from(pf)
          gen.attach_logic_instructions(fields)

          expect(fields.find { |f| f[:id] == multiselect.id }[:logic_instructions].split('<br>')).to eq [
            '<em>For Question 2, follow only the first of these instructions that matches your answer.</em>',
            '<em>If you ticked <strong>A</strong> for Question 2, go to <strong>Section B</strong> next.</em>',
            '<em>If you ticked <strong>B</strong> for Question 2, you <strong>do not</strong> need to answer any further questions.</em>'
          ]
        end
      end
    end

    context 'a jump on several options ticked together' do
      let!(:multiselect) do
        create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' }).tap do |field|
          field.insert_at(select_field.ordering + 1)
        end
      end

      it 'describes it in one sentence, since no single answer matches it' do
        options = multiselect.options.order(:ordering)
        store_logic(custom_form, page1.id => { 'jumps' => [jump(multiselect, :contains_all, options.map(&:id), goto: page2)] })
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)

        expect(fields.find { |f| f[:id] == multiselect.id }[:logic_instructions].split('<br>')).to eq [
          '<em>If you ticked all of <strong>A, B</strong> for Question 2, go to <strong>Section B</strong> next.</em>'
        ]
      end

      it 'describes a jump on none of the options in one sentence, since ticking one of them as well stops it' do
        option = multiselect.options.order(:ordering).first
        store_logic(custom_form, page1.id => { 'jumps' => [jump(multiselect, :none_of, [option.id], goto: page2)] })
        pf = IdeaCustomFieldsService.new(custom_form).printable_fields
        gen = described_class.new(pf, IdeaCustomFieldsService.new(custom_form).all_fields, 'en')
        fields = build_field_hashes_from(pf)
        gen.attach_logic_instructions(fields)

        expect(fields.find { |f| f[:id] == multiselect.id }[:logic_instructions].split('<br>')).to eq [
          '<em>If you answered Question 2, but <strong>did not</strong> tick <strong>A</strong>, go to <strong>Section B</strong> next.</em>'
        ]
      end
    end

    context 'jumps to a later page' do
      let!(:page3) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'Third page' }).tap { |page| page.insert_at(end_page.ordering) } }

      it 'describes a jump on an option and a page default that go to it' do
        store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [select_field.options.first.id], goto: page3)] })
        store_field_logic(page2, { 'next' => page3.id })
        fields = build_field_hashes
        generator.attach_logic_instructions(fields)

        expect(fields.find { |f| f[:id] == select_field.id }[:logic_instructions])
          .to eq '<em>If you answered <strong>A</strong> for Question 1, go to <strong>Section C</strong> next.</em>'
        expect(fields.find { |f| f[:id] == text_field.id }[:logic_instructions]).to eq '<em>Go to <strong>Section C</strong> next.</em>'
      end
    end

    context 'jumps on options after the 26th' do
      before do
        (3..28).each do |number|
          select_field.options.create!(key: "option_#{number}", title_multiloc: { 'en' => "Option #{number}" })
        end
        store_field_logic(page1, { 'jumps' => [
          jump(select_field, :one_of, [select_field.options[27].id], goto: 'end'),
          jump(select_field, :one_of, [select_field.options[26].id], goto: page2)
        ] })
      end

      it 'continues with AA and AB after Z, on the options and in the instructions', :aggregate_failures do
        options = select_field.options
        expect(generator.option_title(select_field, options[25], 25)).to eq 'Z) Option 26'
        expect(generator.option_title(select_field, options[26], 26)).to eq 'AA) Option 27'
        expect(generator.option_title(select_field, options[27], 27)).to eq 'AB) Option 28'

        fields = build_field_hashes
        generator.attach_logic_instructions(fields)

        instructions = fields.find { |f| f[:id] == select_field.id }[:logic_instructions]
        expect(instructions).to include 'If you answered <strong>AA</strong> for Question 1, go to <strong>Section B</strong> next.'
        expect(instructions).to include 'If you answered <strong>AB</strong> for Question 1, you <strong>do not</strong> need to answer any further questions.'
      end

      it 'prints the instructions in option order, not in the order the jumps are stored, with the options that go to the same place together' do
        store_field_logic(page1, { 'jumps' => [
          jump(select_field, :one_of, [select_field.options[25].id], goto: 'end'),
          jump(select_field, :one_of, [select_field.options[26].id], goto: page2),
          jump(select_field, :one_of, [select_field.options[1].id], goto: page2)
        ] })
        fields = build_field_hashes
        generator.attach_logic_instructions(fields)

        instructions = fields.find { |f| f[:id] == select_field.id }[:logic_instructions]
        expect(instructions).to eq [
          '<em>If your answer to Question 1 was one of: <strong>B, AA</strong>, go to <strong>Section B</strong> next.</em>',
          '<em>If you answered <strong>Z</strong> for Question 1, you <strong>do not</strong> need to answer any further questions.</em>'
        ].join('<br>')
      end
    end

    context 'jumps on a question of a later page' do
      let!(:other_field) do
        create(:custom_field_select, resource: custom_form, key: 'other_select', title_multiloc: { 'en' => 'Other' }).tap do |field|
          field.options.create!(key: 'yes', title_multiloc: { 'en' => 'Yes' })
          field.insert_at(page2.ordering + 1)
        end
      end

      before do
        store_logic(custom_form, page1.id => { 'jumps' => [
          jump(other_field, :one_of, [other_field.options.first.id], goto: 'end'),
          jump(select_field, :one_of, [select_field.options.first.id], goto: page2)
        ] })
      end

      it 'leaves them out' do
        fields = build_field_hashes
        generator.attach_logic_instructions(fields)

        instructions = fields.find { |f| f[:id] == select_field.id }[:logic_instructions]
        expect(instructions).to eq '<em>If you answered <strong>A</strong> for Question 1, go to <strong>Section B</strong> next.</em>'
      end
    end

    context 'no logic on the form' do
      it 'does not attach any instructions' do
        fields = build_field_hashes
        generator.attach_logic_instructions(fields)

        fields.each do |field|
          expect(field[:logic_instructions]).to be_nil
        end
      end
    end
  end

  describe '#attach_display_instructions' do
    let(:red) { select_field.options.first }
    let(:blue) { select_field.options.second }
    # The second page is the last one before the end page.
    let(:skip_to_end) { '<br><em>Otherwise, you <strong>do not</strong> need to answer any further questions.</em>' }

    # A single condition is stored as a rule of one condition.
    def display_instruction(field, condition, locale: 'en')
      store_field_logic(field, { 'display' => FormLogic::Conditions.rule?(condition) ? condition : { 'all' => [condition] } })
      fields = build_field_hashes_from(IdeaCustomFieldsService.new(custom_form).printable_fields)
      described_class.new(IdeaCustomFieldsService.new(custom_form).printable_fields, all_fields, locale).attach_display_instructions(fields)
      fields.find { |f| f[:id] == field.id }[:display_instruction]
    end

    it 'describes a condition on one answer' do
      expect(display_instruction(text_field, { 'field' => select_field.id, 'op' => 'one_of', 'value' => [red.id] }))
        .to eq '<em>Only answer this question if you answered <strong>A</strong> for Question 1.</em>'
    end

    it 'lists the answers of a condition on several answers' do
      expect(display_instruction(text_field, { 'field' => select_field.id, 'op' => 'one_of', 'value' => [red.id, blue.id] }))
        .to eq '<em>Only answer this question if your answer to Question 1 was one of: <strong>A, B</strong>.</em>'
    end

    it 'describes a condition that excludes an answer' do
      expect(display_instruction(text_field, { 'field' => select_field.id, 'op' => 'none_of', 'value' => [blue.id] }))
        .to eq '<em>Only answer this question if you answered Question 1, but <strong>not</strong> with <strong>B</strong>.</em>'
    end

    it 'describes whether a question was answered' do
      expect(display_instruction(text_field, { 'field' => select_field.id, 'op' => 'absent' }))
        .to eq '<em>Only answer this question if you <strong>did not</strong> answer Question 1.</em>'
    end

    it 'describes the condition of a page as one of its section' do
      expect(display_instruction(page2, { 'field' => select_field.id, 'op' => 'present' }))
        .to eq "<em>Only fill in this section if you answered Question 1.</em>#{skip_to_end}"
    end

    it 'says which section to go to when the section is not for the respondent' do
      page3 = create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'Third page' })
      page3.insert_at(end_page.ordering)

      expect(display_instruction(page2, { 'field' => select_field.id, 'op' => 'present' }).split('<br>')).to eq [
        '<em>Only fill in this section if you answered Question 1.</em>',
        '<em>Otherwise, go to <strong>Section C</strong> next.</em>'
      ]
    end

    it 'describes ticked options and scale values' do
      multiselect = create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' })
      multiselect.insert_at(2)
      scale = create(:custom_field_linear_scale, resource: custom_form, maximum: 5, title_multiloc: { 'en' => 'How often?' })
      scale.insert_at(3)
      options = multiselect.options.order(:ordering)

      expect(display_instruction(text_field, { 'field' => multiselect.id, 'op' => 'contains_all', 'value' => options.map(&:id) }))
        .to eq '<em>Only answer this question if you ticked all of these for Question 2: <strong>A, B</strong>.</em>'
      expect(display_instruction(text_field, { 'field' => multiselect.id, 'op' => 'contains_any', 'value' => [options.second.id] }))
        .to eq '<em>Only answer this question if you ticked <strong>B</strong> for Question 2.</em>'
      expect(display_instruction(text_field, { 'field' => scale.id, 'op' => 'one_of', 'value' => [4, 5] }))
        .to eq '<em>Only answer this question if your answer to Question 3 was one of: <strong>4, 5</strong>.</em>'
    end

    it 'describes a condition on ticking an option not in the list' do
      multiselect = create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' })
      multiselect.insert_at(2)
      options = multiselect.options.order(:ordering)

      expect(display_instruction(text_field, { 'field' => multiselect.id, 'op' => 'contains_other_than', 'value' => [options.first.id] }))
        .to eq '<em>Only answer this question if, for Question 2, you ticked something other than: <strong>A</strong>.</em>'
    end

    it 'describes options that were not ticked on an answered multiple choice question' do
      multiselect = create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' })
      multiselect.insert_at(2)
      options = multiselect.options.order(:ordering)

      expect(display_instruction(text_field, { 'field' => multiselect.id, 'op' => 'none_of', 'value' => [options.second.id] }))
        .to eq '<em>Only answer this question if you answered Question 2, but <strong>did not</strong> tick <strong>B</strong>.</em>'
      expect(display_instruction(page2, { 'field' => multiselect.id, 'op' => 'none_of', 'value' => options.map(&:id) }))
        .to eq "<em>Only fill in this section if you answered Question 2, but ticked none of: <strong>A, B</strong>.</em>#{skip_to_end}"
    end

    it 'describes a comparison on a number question' do
      number = create(:custom_field_number, resource: custom_form, title_multiloc: { 'en' => 'Age' })
      number.insert_at(2)

      expect(display_instruction(text_field, { 'field' => number.id, 'op' => 'lt', 'value' => 18 }))
        .to eq '<em>Only answer this question if your answer to Question 2 was less than <strong>18</strong>.</em>'
      expect(display_instruction(page2, { 'field' => number.id, 'op' => 'gte', 'value' => 2.5 }))
        .to eq "<em>Only fill in this section if your answer to Question 2 was <strong>2.5</strong> or more.</em>#{skip_to_end}"
    end

    it 'describes a condition on a matrix statement' do
      matrix = create(:custom_field_matrix_linear_scale, resource: custom_form)
      matrix.insert_at(2)
      statement = matrix.matrix_statements.first
      condition = { 'field' => matrix.id, 'statement' => statement.id }

      expect(display_instruction(text_field, condition.merge('op' => 'one_of', 'value' => [1, 2])))
        .to eq '<em>Only answer this question if your answer to “We should send more animals into space” in Question 2 was one of: <strong>Strongly disagree, 2</strong>.</em>'
      expect(display_instruction(page2, condition.merge('op' => 'none_of', 'value' => [5])))
        .to eq "<em>Only fill in this section if you answered “We should send more animals into space” in Question 2, but <strong>not</strong> with <strong>Strongly agree</strong>.</em>#{skip_to_end}"
      expect(display_instruction(text_field, condition.merge('op' => 'absent')))
        .to eq '<em>Only answer this question if you <strong>did not</strong> answer “We should send more animals into space” in Question 2.</em>'
    end

    it "writes the number of a comparison as the form's language does" do
      number = create(:custom_field_number, resource: custom_form)
      number.insert_at(2)
      condition = { 'field' => number.id, 'op' => 'gt', 'value' => 1250.5 }

      expect(display_instruction(text_field, condition)).to include '<strong>1,250.5</strong>'
      expect(display_instruction(text_field, condition, locale: 'nl-BE')).to include '<strong>1.250,5</strong>'
    end

    it 'leaves out conditions the form builder does not make' do
      scale = create(:custom_field_linear_scale, resource: custom_form, maximum: 5, title_multiloc: { 'en' => 'How often?' })
      scale.insert_at(2)

      expect(display_instruction(text_field, { 'field' => scale.id, 'op' => 'gte', 'value' => 4 })).to be_nil
      expect(display_instruction(text_field, { 'all' => [
        { 'field' => select_field.id, 'op' => 'present' }, { 'field' => scale.id, 'op' => 'gte', 'value' => 4 }
      ] })).to be_nil
    end

    it 'lists the conditions of a rule under a line saying whether all or one of them must apply' do
      multiselect = create(:custom_field_multiselect, :with_options, resource: custom_form, title_multiloc: { 'en' => 'Sports' })
      multiselect.insert_at(2)
      matrix = create(:custom_field_matrix_linear_scale, resource: custom_form)
      matrix.insert_at(3)
      options = multiselect.options.order(:ordering)

      expect(display_instruction(text_field, { 'all' => [
        { 'field' => select_field.id, 'op' => 'one_of', 'value' => [red.id, blue.id] },
        { 'field' => multiselect.id, 'op' => 'contains_any', 'value' => [options.first.id] }
      ] }).split('<br>')).to eq [
        '<em>Only answer this question if <strong>all</strong> of these apply to you:</em>',
        '&bull; <em>Your answer to Question 1 was one of: <strong>A, B</strong>.</em>',
        '&bull; <em>You ticked <strong>A</strong> for Question 2.</em>'
      ]
      expect(display_instruction(page2, { 'any' => [
        { 'field' => multiselect.id, 'op' => 'none_of', 'value' => [options.second.id] },
        { 'field' => matrix.id, 'statement' => matrix.matrix_statements.first.id, 'op' => 'one_of', 'value' => [1] }
      ] }).split('<br>')).to eq [
        '<em>Only fill in this section if <strong>at least one</strong> of these applies to you:</em>',
        '&bull; <em>You answered Question 2, but <strong>did not</strong> tick <strong>B</strong>.</em>',
        '&bull; <em>You answered <strong>Strongly disagree</strong> for “We should send more animals into space” in Question 3.</em>',
        '<em>Otherwise, you <strong>do not</strong> need to answer any further questions.</em>'
      ]
    end

    it 'does not attach any instruction without display conditions' do
      fields = build_field_hashes
      generator.attach_display_instructions(fields)

      expect(fields.pluck(:display_instruction)).to all(be_nil)
    end
  end

  private

  def build_field_hashes
    build_field_hashes_from(printable_fields)
  end

  def build_field_hashes_from(fields)
    question_num = 0
    fields.filter_map do |field|
      next if field.title_multiloc['en'].blank? && !field.page?

      {
        id: field.id,
        input_type: field.input_type,
        question_number_int: field.supports_submission? ? (question_num += 1) : nil,
        logic_instructions: nil
      }
    end
  end
end
