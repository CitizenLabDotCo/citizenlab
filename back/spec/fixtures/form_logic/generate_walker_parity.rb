# frozen_string_literal: true

# Writes walker/generated.json: random forms and answers, with the Ruby walker's results as the
# expected ones, so the TS walker is checked against Ruby on cases nobody wrote by hand.
#   bin/rails runner ./spec/fixtures/form_logic/generate_walker_parity.rb spec/fixtures/form_logic/walker/generated.json
class GenerateWalkerParity
  OPS = FormLogic::Conditions::OPERATORS
  REQUIRED_VALUES = [true, false, nil, 'true'].freeze
  SCALARS = ['a', 'b', 'c', '', ' ', 1, 2, 3, 3.0, 0, -1, true, false, '1', nil].freeze
  OPTION_KEYS = %w[a b c].freeze
  SPECIAL_PAGE_KEYS = { 'user' => 'user_page', 'the-end' => 'form_end' }.freeze

  def call
    srand(20_261_204)
    cases = []
    while cases.size < 400
      form = self.form
      questions = form['fields'].reject { |field| field['input_type'] == 'page' }
      answers = (questions + [{ 'id' => 'ghost' }]).sample(rand(0..questions.size + 1)).to_h { |q| [q['id'], answer(q)] }
      begin
        walker = FormLogic::SurveyWalker.new(form['fields'].map { |field| FormLogic::Field.from_h(field) })
        cases << { 'description' => "generated case #{cases.size + 1}", 'form' => form, 'answers' => answers, 'expected' => walker.walk(answers).to_h }
      rescue FormLogic::InvalidProgram
        next
      end
    end

    {
      'description' => 'Random forms and answers to catch Ruby/TS differences nobody thought of. Generated; ' \
                       'the expected results are what the Ruby walker returned. Regenerate rather than edit.',
      'cases' => cases
    }
  end

  private

  def value_for(op, question)
    options = question && question['options']
    case op
    when 'present', 'absent' then rand < 0.8 ? :none : 'x'
    when 'one_of', 'none_of', 'contains_any', 'contains_all', 'contains_other_than'
      return options.pluck('id').sample(rand(0..2)) + (rand < 0.2 ? ['gone'] : []) if options && rand < 0.85

      rand < 0.85 ? SCALARS.sample(rand(0..3)) : SCALARS.sample
    else rand < 0.8 ? [1, 2, 3, 4, 2.5, 0].sample : SCALARS.sample
    end
  end

  def answer(question)
    if question['options'] && rand < 0.7
      keys = OPTION_KEYS + ['gone']
      return rand < 0.5 ? keys.sample : keys.sample(rand(0..3))
    end

    case rand(4)
    when 0 then SCALARS.sample
    when 1 then SCALARS.compact.sample(rand(0..3))
    when 2 then [1, 2, 3, 4, 5].sample
    else [{}, [], { 'en' => 'x' }, [['a']], ['a', 1]].sample
    end
  end

  def condition(questions, depth = 0)
    if depth < 2 && rand < 0.3
      kind = %w[all any not].sample
      return { 'not' => condition(questions, depth + 1) } if kind == 'not'

      return { kind => Array.new(rand(0..3)) { condition(questions, depth + 1) } }
    end
    op = OPS.sample
    question = rand < 0.1 ? nil : questions.sample
    leaf = { 'field' => question ? question['id'] : 'ghost', 'op' => op }
    value = value_for(op, question)
    leaf['value'] = value unless value == :none
    leaf
  end

  def form
    page_ids = Array.new(rand(1..5)) { |i| "p#{i + 1}" }
    page_ids << 'user' if rand < 0.2
    page_ids << 'the-end' if rand < 0.5
    fields = []
    questions = []
    page_ids.each do |page_id|
      page = { 'id' => page_id, 'input_type' => 'page' }
      page['key'] = SPECIAL_PAGE_KEYS[page_id] if SPECIAL_PAGE_KEYS.key?(page_id)
      page['enabled'] = false if page['key'].nil? && rand < 0.1
      fields << page
      next if page_id == 'the-end'

      rand(0..3).times do
        id = "q#{questions.size + 1}"
        question = { 'id' => id, 'input_type' => 'text', 'required' => REQUIRED_VALUES.sample }
        if rand < 0.4
          question['input_type'] = 'select'
          question['options'] = OPTION_KEYS.map { |key| { 'id' => "#{id}-#{key}", 'key' => key } }
        end
        question['enabled'] = false if rand < 0.1
        questions << question
        fields << question
      end
    end

    targets = page_ids + %w[end nope]
    fields.each do |field|
      logic = {}
      if field['input_type'] == 'page'
        logic['jumps'] = Array.new(rand(0..3)) { { 'when' => condition(questions), 'goto' => targets.sample } } if rand < 0.7
        logic['next'] = targets.sample if rand < 0.4
        logic['display'] = condition(questions) if rand < 0.25
      else
        logic['display'] = condition(questions) if rand < 0.3
        logic['required_if'] = condition(questions) if rand < 0.2
      end
      field['logic'] = logic if logic.any?
    end
    { 'fields' => fields }
  end
end

SPACED_PUNCTUATION = %w[, :].freeze

# One case per line, with a space after each comma and colon outside strings.
def one_line(value)
  in_string = escaped = false
  JSON.generate(value).each_char.map do |char|
    if in_string
      in_string = false if char == '"' && !escaped
      escaped = char == '\\' && !escaped
      char
    else
      in_string = char == '"'
      SPACED_PUNCTUATION.include?(char) ? "#{char} " : char
    end
  end.join
end

result = GenerateWalkerParity.new.call
cases = result['cases'].map { |test_case| "    #{one_line(test_case)}" }
File.write(ARGV.fetch(0), "{\n  \"description\": #{result['description'].to_json},\n  \"cases\": [\n#{cases.join(",\n")}\n  ]\n}\n")
