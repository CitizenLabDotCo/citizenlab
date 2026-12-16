# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic::Validator do
  def page(id, **attributes)
    FormLogic::Field.from_h({ 'id' => id, 'key' => id, 'input_type' => 'page' }.merge(attributes.stringify_keys))
  end

  def question(id, input_type, options: [], **attributes)
    FormLogic::Field.from_h({
      'id' => id, 'key' => id, 'input_type' => input_type,
      'options' => options.map { |option| { 'id' => "#{option}-id", 'key' => option } }
    }.merge(attributes.stringify_keys))
  end

  let(:fields) do
    [
      page('p1'),
      question('colour', 'select', options: %w[red blue]),
      question('tags', 'multiselect', options: %w[a b]),
      question('score', 'linear_scale', maximum: 5),
      question('text', 'text'),
      question('old', 'select', options: %w[x], enabled: false),
      page('p2'),
      question('later', 'select', options: %w[y]),
      page('p3'),
      page('the-end', key: 'form_end')
    ]
  end

  # A rule with one condition.
  def single(...)
    { 'all' => [condition(...)] }
  end

  def condition(field, op, value = :none)
    value == :none ? { 'field' => field, 'op' => op } : { 'field' => field, 'op' => op, 'value' => value }
  end

  def errors_for(logic) = described_class.new(fields, logic).call

  def page_jump(condition, goto = 'p3', on: 'p1') = { on => { 'jumps' => [{ 'when' => condition, 'goto' => goto }] } }

  it 'accepts no logic' do
    expect(errors_for({})).to eq({})
  end

  it 'accepts valid logic of every kind' do
    logic = {
      'p1' => {
        'jumps' => [
          { 'when' => single('colour', 'one_of', %w[red-id]), 'goto' => 'p3' },
          { 'when' => { 'all' => [condition('tags', 'contains_any', %w[a-id]), condition('score', 'one_of', [4, 5])] }, 'goto' => 'end' },
          { 'when' => { 'any' => [condition('score', 'one_of', [1, 2]), condition('colour', 'absent')] }, 'goto' => 'the-end' }
        ],
        'next' => 'p3'
      },
      'p2' => { 'next' => 'end' },
      'later' => { 'display' => single('colour', 'none_of', %w[blue-id]) }
    }

    expect(errors_for(logic)).to eq({})
  end

  it 'rejects a jump on a question from an earlier page' do
    expect(errors_for(page_jump(single('colour', 'present'), 'the-end', on: 'p2'))).to eq(
      'p2' => [{ error: :source_not_on_page, path: 'jumps.0.when.all.0', value: 'colour' }]
    )
  end

  it 'rejects a jump with one of its conditions on a question from an earlier page' do
    logic = page_jump({ 'any' => [condition('later', 'present'), condition('colour', 'present')] }, 'the-end', on: 'p2')

    expect(errors_for(logic)).to eq('p2' => [{ error: :source_not_on_page, path: 'jumps.0.when.any.1', value: 'colour' }])
  end

  describe 'shape' do
    it 'rejects keys that do not belong to a page' do
      expect(errors_for('p1' => { 'required_if' => single('colour', 'present'), 'foo' => 1 })).to eq(
        'p1' => [{ error: :unknown_key, path: 'required_if' }, { error: :unknown_key, path: 'foo' }]
      )
    end

    it 'rejects keys that do not belong to a question' do
      expect(errors_for('later' => { 'jumps' => [], 'next' => 'p3', 'required_if' => single('colour', 'present') })).to eq(
        'later' => [{ error: :unknown_key, path: 'jumps' }, { error: :unknown_key, path: 'next' }, { error: :unknown_key, path: 'required_if' }]
      )
    end

    it 'rejects logic that is not an object, and jumps that are not a list' do
      expect(errors_for('p1' => [], 'p2' => { 'jumps' => {} })).to eq(
        'p1' => [{ error: :invalid_logic, path: '' }], 'p2' => [{ error: :invalid_logic, path: 'jumps' }]
      )
    end

    it 'rejects a jump without a condition or a target' do
      expect(errors_for('p1' => { 'jumps' => [{ 'goto' => 'p3' }, { 'when' => single('colour', 'present') }, 'p3'] })).to eq(
        'p1' => [
          { error: :invalid_condition, path: 'jumps.0.when' },
          { error: :unknown_target, path: 'jumps.1.goto', value: nil },
          { error: :invalid_logic, path: 'jumps.2' }
        ]
      )
    end

    it 'rejects keys that do not belong to a jump' do
      expect(errors_for('p1' => { 'jumps' => [{ 'when' => single('colour', 'present'), 'goto' => 'p3', 'goto_page_id' => 'p3' }] })).to eq(
        'p1' => [{ error: :unknown_key, path: 'jumps.0.goto_page_id' }]
      )
    end

    it 'rejects malformed conditions' do
      logic = { 'p1' => { 'jumps' => [
        { 'when' => { 'all' => [] }, 'goto' => 'p3' },
        { 'when' => { 'any' => single('colour', 'present') }, 'goto' => 'p3' },
        { 'when' => { 'all' => [condition('colour', 'present')], 'any' => [condition('colour', 'present')] }, 'goto' => 'p3' },
        { 'when' => { 'all' => [{ 'field' => 'colour' }] }, 'goto' => 'p3' },
        { 'when' => { 'not' => nil }, 'goto' => 'p3' },
        { 'when' => { 'all' => [condition('colour', 'present').merge('extra' => 1)] }, 'goto' => 'p3' },
        { 'when' => single('colour', 'present').merge('extra' => 1), 'goto' => 'p3' },
        { 'when' => 'colour', 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([
        { error: :empty_group, path: 'jumps.0.when.all' },
        { error: :invalid_condition, path: 'jumps.1.when.any' },
        { error: :invalid_condition, path: 'jumps.2.when' },
        { error: :unknown_operator, path: 'jumps.3.when.all.0', value: nil },
        { error: :unsupported_condition, path: 'jumps.4.when' },
        { error: :invalid_condition, path: 'jumps.5.when.all.0' },
        { error: :invalid_condition, path: 'jumps.6.when' },
        { error: :invalid_condition, path: 'jumps.7.when' }
      ])
    end

    # A rule with a single condition still has `all` or `any`, like the rows that store it.
    it 'refuses a bare condition, in jumps and display conditions' do
      logic = {
        'p1' => { 'jumps' => [{ 'when' => condition('colour', 'present'), 'goto' => 'p3' }] },
        'later' => { 'display' => condition('colour', 'present') }
      }

      expect(errors_for(logic)).to eq(
        'p1' => [{ error: :bare_condition, path: 'jumps.0.when' }],
        'later' => [{ error: :bare_condition, path: 'display' }]
      )
    end

    it 'points into a rule' do
      rule = { 'any' => [condition('colour', 'present'), condition('nope', 'present')] }

      expect(errors_for(page_jump(rule))).to eq(
        'p1' => [{ error: :unknown_field, path: 'jumps.0.when.any.1', value: 'nope' }]
      )
    end

    # Storage holds one list of conditions per rule.
    it 'never accepts a negated condition or a rule in a rule, in jumps or display conditions' do
      nested = { 'all' => [condition('colour', 'present'), { 'any' => [condition('colour', 'present'), condition('score', 'absent')] }] }
      negated = { 'not' => single('colour', 'present') }
      logic = {
        'p1' => { 'jumps' => [{ 'when' => nested, 'goto' => 'p3' }, { 'when' => negated, 'goto' => 'p3' }] },
        'later' => { 'display' => { 'any' => [negated, condition('score', 'present')] } }
      }

      expect(errors_for(logic)).to eq(
        'p1' => [
          { error: :unsupported_condition, path: 'jumps.0.when.all.1' },
          { error: :unsupported_condition, path: 'jumps.1.when' }
        ],
        'later' => [{ error: :unsupported_condition, path: 'display.any.0' }]
      )
    end
  end

  describe 'targets' do
    it 'rejects unknown pages and pages that are not further down the form' do
      logic = {
        'p1' => { 'next' => 'nope' },
        'p2' => { 'jumps' => [
          { 'when' => single('later', 'present'), 'goto' => 'p1' },
          { 'when' => single('later', 'present'), 'goto' => 'p2' },
          { 'when' => single('later', 'present'), 'goto' => 'colour' }
        ] }
      }

      expect(errors_for(logic)).to eq(
        'p1' => [{ error: :unknown_target, path: 'next', value: 'nope' }],
        'p2' => [
          { error: :target_not_forward, path: 'jumps.0.goto', value: 'p1' },
          { error: :target_not_forward, path: 'jumps.1.goto', value: 'p2' },
          { error: :unknown_target, path: 'jumps.2.goto', value: 'colour' }
        ]
      )
    end

    it 'rejects a disabled page as a target' do
      fields << page('hidden', enabled: false)

      expect(errors_for('p3' => { 'next' => 'hidden' })).to eq('p3' => [{ error: :unknown_target, path: 'next', value: 'hidden' }])
    end

    it 'rejects logic on the end page' do
      expect(errors_for('the-end' => { 'next' => 'end' })).to eq('the-end' => [{ error: :logic_on_end_page, path: '' }])
    end

    it 'accepts a null next' do
      expect(errors_for('p1' => { 'next' => nil, 'jumps' => [] })).to eq({})
    end
  end

  describe 'sources' do
    it 'rejects unknown fields, pages, disabled fields and fields further down the form' do
      logic = { 'p1' => { 'jumps' => [
        { 'when' => single('nope', 'present'), 'goto' => 'p3' },
        { 'when' => single('p2', 'present'), 'goto' => 'p3' },
        { 'when' => single('old', 'present'), 'goto' => 'p3' },
        { 'when' => single('later', 'present'), 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([
        { error: :unknown_field, path: 'jumps.0.when.all.0', value: 'nope' },
        { error: :source_is_page, path: 'jumps.1.when.all.0', value: 'p2' },
        { error: :source_disabled, path: 'jumps.2.when.all.0', value: 'old' },
        { error: :source_after_target, path: 'jumps.3.when.all.0', value: 'later' }
      ])
    end

    it 'rejects a display condition on the question itself or on a later question on the same page' do
      fields.insert(2, question('why', 'text'))

      expect(errors_for('why' => { 'display' => { 'all' => [condition('why', 'present'), condition('tags', 'present')] } })).to eq(
        'why' => [
          { error: :source_after_target, path: 'display.all.0', value: 'why' },
          { error: :source_after_target, path: 'display.all.1', value: 'tags' }
        ]
      )
    end

    it 'accepts a page display condition on a question of an earlier page' do
      expect(errors_for('p2' => { 'display' => single('colour', 'one_of', %w[red-id]) })).to eq({})
    end

    it 'rejects a page display condition on a question of the page itself or a later page' do
      expect(errors_for('p2' => { 'display' => single('later', 'present') }, 'p1' => { 'display' => single('colour', 'present') })).to eq(
        'p2' => [{ error: :source_after_target, path: 'display.all.0', value: 'later' }],
        'p1' => [{ error: :source_after_target, path: 'display.all.0', value: 'colour' }]
      )
    end

    it 'rejects a display condition on the end page and the user fields page' do
      fields << page('user', key: 'user_page')

      expect(errors_for('the-end' => { 'display' => single('colour', 'present') }, 'user' => { 'display' => single('colour', 'present') })).to eq(
        'the-end' => [{ error: :logic_on_end_page, path: '' }],
        'user' => [{ error: :display_not_allowed, path: 'display' }]
      )
    end

    it 'accepts a display condition on an earlier question on the same page' do
      expect(errors_for('score' => { 'display' => single('colour', 'present') })).to eq({})
    end

    it 'rejects logic on disabled and unknown fields' do
      expect(errors_for('old' => { 'display' => single('colour', 'present') }, 'gone' => { 'next' => 'p3' })).to eq(
        'old' => [{ error: :field_disabled, path: '' }], 'gone' => [{ error: :unknown_field, path: '', value: 'gone' }]
      )
    end
  end

  describe 'operators and values' do
    it 'rejects operators the source type does not support' do
      logic = { 'p1' => { 'jumps' => [
        { 'when' => single('colour', 'contains_any', %w[red-id]), 'goto' => 'p3' },
        { 'when' => single('tags', 'one_of', %w[a-id]), 'goto' => 'p3' },
        { 'when' => single('text', 'gt', 3), 'goto' => 'p3' },
        { 'when' => single('score', 'between', [1, 2]), 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([
        { error: :operator_not_supported, path: 'jumps.0.when.all.0', value: 'contains_any' },
        { error: :operator_not_supported, path: 'jumps.1.when.all.0', value: 'one_of' },
        { error: :operator_not_supported, path: 'jumps.2.when.all.0', value: 'gt' },
        { error: :unknown_operator, path: 'jumps.3.when.all.0', value: 'between' }
      ])
    end

    it 'accepts whether a question of any type was answered' do
      expect(errors_for('later' => { 'display' => { 'any' => [condition('text', 'present'), condition('text', 'absent')] } })).to eq({})
    end

    it 'rejects a value on present and absent' do
      expect(errors_for(page_jump(single('colour', 'present', 'red-id')))).to eq(
        'p1' => [{ error: :invalid_value, path: 'jumps.0.when.all.0', value: 'red-id' }]
      )
    end

    it 'rejects option lists that are empty, not lists, or contain unknown options' do
      logic = { 'p1' => { 'jumps' => [
        { 'when' => single('colour', 'one_of', []), 'goto' => 'p3' },
        { 'when' => single('colour', 'one_of', 'red-id'), 'goto' => 'p3' },
        { 'when' => single('colour', 'none_of', %w[red-id a-id]), 'goto' => 'p3' },
        { 'when' => single('colour', 'one_of', %w[red]), 'goto' => 'p3' },
        { 'when' => single('tags', 'contains_all', [1]), 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([
        { error: :invalid_value, path: 'jumps.0.when.all.0', value: [] },
        { error: :invalid_value, path: 'jumps.1.when.all.0', value: 'red-id' },
        { error: :unknown_option, path: 'jumps.2.when.all.0', value: 'a-id' },
        { error: :unknown_option, path: 'jumps.3.when.all.0', value: 'red' },
        { error: :unknown_option, path: 'jumps.4.when.all.0', value: 1 }
      ])
    end

    it 'rejects scale values that are not whole numbers between 1 and the maximum' do
      logic = { 'p1' => { 'jumps' => [
        { 'when' => single('score', 'one_of', [0]), 'goto' => 'p3' },
        { 'when' => single('score', 'none_of', [6]), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of', [2.5]), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of', ['3']), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of', [1, 9]), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of'), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of', [5]), 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([
        { error: :invalid_value, path: 'jumps.0.when.all.0', value: 0 },
        { error: :invalid_value, path: 'jumps.1.when.all.0', value: 6 },
        { error: :invalid_value, path: 'jumps.2.when.all.0', value: 2.5 },
        { error: :invalid_value, path: 'jumps.3.when.all.0', value: '3' },
        { error: :invalid_value, path: 'jumps.4.when.all.0', value: 9 },
        { error: :invalid_value, path: 'jumps.5.when.all.0', value: nil }
      ])
    end

    it 'refuses comparisons on a scale, which only a number question has' do
      logic = { 'p1' => { 'jumps' => %w[eq gt gte lt lte].map { |op| { 'when' => single('score', op, 3), 'goto' => 'p3' } } } }

      expect(errors_for(logic)['p1']).to eq(%w[eq gt gte lt lte].each_with_index.map do |op, index|
        { error: :operator_not_supported, path: "jumps.#{index}.when.all.0", value: op }
      end)
    end

    it 'checks sentiment values against the maximum like other scales' do
      fields[3] = question('score', 'sentiment_linear_scale', maximum: 5)
      logic = { 'p1' => { 'jumps' => [
        { 'when' => single('score', 'one_of', [5]), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of', [1, 6]), 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([{ error: :invalid_value, path: 'jumps.1.when.all.0', value: 6 }])
    end

    it 'accepts any whole number for a scale without a maximum' do
      fields[3] = question('score', 'linear_scale')

      expect(errors_for(page_jump(single('score', 'one_of', [50])))).to eq({})
    end

    it 'accepts any number for a number question, and only a number' do
      fields[3] = question('score', 'number')
      logic = { 'p1' => { 'jumps' => [
        { 'when' => single('score', 'lt', -2.5), 'goto' => 'p3' },
        { 'when' => single('score', 'gte', 0), 'goto' => 'p3' },
        { 'when' => single('score', 'eq', 1_000_000), 'goto' => 'p3' },
        { 'when' => single('score', 'gt', '18'), 'goto' => 'p3' },
        { 'when' => single('score', 'lte'), 'goto' => 'p3' },
        { 'when' => single('score', 'one_of', [18]), 'goto' => 'p3' }
      ] } }

      expect(errors_for(logic)['p1']).to eq([
        { error: :invalid_value, path: 'jumps.3.when.all.0', value: '18' },
        { error: :invalid_value, path: 'jumps.4.when.all.0', value: nil },
        { error: :operator_not_supported, path: 'jumps.5.when.all.0', value: 'one_of' }
      ])
    end
  end

  describe 'matrix statements' do
    before do
      fields[3] = FormLogic::Field.from_h(
        'id' => 'score', 'key' => 'score', 'input_type' => 'matrix_linear_scale', 'maximum' => 5,
        'matrix_statements' => [{ 'id' => 'safety-id', 'key' => 'safety' }]
      )
    end

    def statement_single(op, value = :none, statement: 'safety-id')
      { 'all' => [condition('score', op, value).merge('statement' => statement)] }
    end

    it 'accepts a condition on a statement with values on its scale' do
      logic = page_jump(statement_single('one_of', [5])).merge('later' => { 'display' => statement_single('one_of', [1, 2]) })

      expect(errors_for(logic)).to eq({})
    end

    it 'refuses a condition on the whole matrix' do
      expect(errors_for(page_jump(single('score', 'present')))['p1']).to eq([{ error: :statement_missing, path: 'jumps.0.when.all.0' }])
    end

    it 'refuses a statement the matrix does not have' do
      expect(errors_for(page_jump(statement_single('present', statement: 'other-id')))['p1']).to eq(
        [{ error: :unknown_statement, path: 'jumps.0.when.all.0', value: 'other-id' }]
      )
    end

    it 'refuses a statement on another question' do
      expect(errors_for(page_jump({ 'all' => [condition('colour', 'present').merge('statement' => 'safety-id')] }))['p1']).to eq(
        [{ error: :statement_not_allowed, path: 'jumps.0.when.all.0', value: 'safety-id' }]
      )
    end

    it 'refuses values off the scale' do
      expect(errors_for(page_jump(statement_single('one_of', [6])))['p1']).to eq([{ error: :invalid_value, path: 'jumps.0.when.all.0', value: 6 }])
    end
  end
end
