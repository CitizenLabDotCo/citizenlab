# frozen_string_literal: true

module FormLogic
  # Walks the form for one respondent's answers, the way a respondent clicks through the
  # survey. Takes the fields in form order and the form's logic, keyed by field id (as stored).
  #
  # Semantics, identical in walkSurvey.ts and pinned by the shared fixtures in
  # back/spec/fixtures/form_logic/walker:
  # - Like the survey form, disabled fields are left out: questions of a disabled page join the
  #   page before it, and questions before the first page are on no page.
  # - Jumps are first-match; no match means `next`; no `next` means the following page.
  # - "end" and the end page go to the user fields page when the form has one, so it can never
  #   be skipped; otherwise "end" goes to the end page, or ends the walk when there is none. An
  #   unknown page, the current page or an earlier page ends the walk, after the user fields
  #   page when there is one.
  # - A page whose `display` doesn't match is skipped with its questions: it is not on the path,
  #   and its jumps and `next` don't count, so the walk goes on with the following page.
  # - A jump on a question that is disabled or not in the form never matches, and a display or
  #   required_if condition on one is left out.
  # - Answers to questions with options are option keys; conditions list option ids. A key is
  #   looked up to its option's id before a condition is checked. Likewise, answers to a matrix
  #   are keyed by statement key, and conditions name statements by id.
  # - Conditions only see answers to questions that were visible on the walk so far, so an
  #   answer left behind on a hidden question or skipped page never triggers anything.
  class SurveyWalker
    Walk = Struct.new(:path, :visible_ids, :required_ids, :answers, keyword_init: true) do
      def to_h
        { 'path' => path, 'visible_ids' => visible_ids, 'required_ids' => required_ids, 'answers' => answers }
      end
    end

    # A page as walked: its enabled questions, the jumps that can match, targets resolved, and its
    # display condition when it applies.
    Page = Data.define(:id, :question_ids, :jumps, :next_target, :display)

    attr_reader :pages

    # logic: { field id => its logic }; by default, the logic each field carries.
    def initialize(fields, logic = nil)
      @fields = fields.map { |field| Field.wrap(field) }.select(&:enabled)
      @logic = logic || @fields.to_h { |field| [field.id, field.logic] }
      @questions = @fields.select(&:question?).index_by(&:id)
      @user_page = @fields.find(&:user_page?)
      @end_page = @fields.find(&:form_end?)
      @form_page_index = @fields.select(&:page?).each_with_index.to_h { |page, index| [page.id, index] }
      @pages = build_pages
      @page_index = @pages.each_with_index.to_h { |page, index| [page.id, index] }
    end

    # answers: { question id => answer }
    def walk(answers)
      answers = answers.to_h.transform_keys(&:to_s)
      walk = Walk.new(path: [], visible_ids: [], required_ids: [], answers: {})
      seen = {}
      # Jumps only go forward, so the walk visits the pages in order, once.
      next_page = 0

      @pages.each_with_index do |page, index|
        next if index < next_page # jumped over
        next unless displayed?(page.display, seen)

        walk.path << page.id
        page.question_ids.each { |id| visit_question(id, answers, walk, seen) }
        next_page = next_index(page, index, seen)
        break unless next_page
      end

      walk
    end

    # Whether a target, resolved as in `pages`, is where "end" leads: the user fields page, the end
    # page, or the end itself when the form has neither.
    def survey_end?(target)
      [END_TARGET, (@user_page || @end_page)&.id].compact.include?(target)
    end

    # The first of the jumps (of `pages`, with resolved targets) that matches the answers, as
    # given by respondents: { question id => answer }.
    def matching_jump(jumps, answers)
      seen = answers.to_h { |id, answer| [id.to_s, condition_answer(id.to_s, answer)] }
      jumps.find { |jump| Conditions.match?(jump['when'], seen) }
    end

    # The display condition of a page or question, nil when it has none or when it is left out
    # because it uses a question that is disabled or not in the form.
    def display_condition(field_id)
      condition = (@logic[field_id] || {})['display']
      condition if applies?(condition)
    end

    private

    def build_pages
      pages = []
      @fields.each do |field|
        if field.page?
          display = (@logic[field.id] || {})['display']
          pages << Page.new(id: field.id, question_ids: [], jumps: page_jumps(field), next_target: page_next(field), display: applies?(display) ? display : nil)
        elsif pages.any?
          pages.last.question_ids << field.id
        end
      end
      pages
    end

    def page_jumps(page)
      Array((@logic[page.id] || {})['jumps']).filter_map do |jump|
        next unless jump.is_a?(Hash) && known_questions?(jump['when'])

        { 'when' => jump['when'], 'goto' => resolve_target(page, jump['goto']) }
      end
    end

    def page_next(page)
      target = (@logic[page.id] || {})['next']
      target && resolve_target(page, target)
    end

    # A condition on a question that is disabled or not in the form is left out.
    def applies?(condition)
      !condition.nil? && known_questions?(condition)
    end

    def known_questions?(condition)
      return false unless condition.is_a?(Hash)

      %w[all any].each do |group|
        return condition[group].is_a?(Array) && condition[group].all? { |part| known_questions?(part) } if condition.key?(group)
      end
      return known_questions?(condition['not']) if condition.key?('not')

      @questions.key?(condition['field'])
    end

    def resolve_target(page, target)
      return (@user_page || @end_page)&.id || target if target == END_TARGET
      return @user_page.id if @user_page && (target == @end_page&.id || ends_walk?(page, target))

      target
    end

    # A jump without a target goes to the next page, so only a target that is not a later page
    # of the form ends the walk.
    def ends_walk?(page, target)
      return false if target.nil?

      index = @form_page_index[target]
      index.nil? || index <= @form_page_index[page.id]
    end

    def displayed?(condition, seen)
      !applies?(condition) || Conditions.match?(condition, seen)
    end

    def visit_question(id, answers, walk, seen)
      logic = @logic[id] || {}
      return unless displayed?(logic['display'], seen)

      walk.visible_ids << id
      if answers.key?(id)
        walk.answers[id] = answers[id]
        seen[id] = condition_answer(id, answers[id])
      end
      required = @questions[id].required == true ||
                 (applies?(logic['required_if']) && Conditions.match?(logic['required_if'], seen))
      walk.required_ids << id if required
    end

    # An answer as the conditions see it: option keys become option ids, and the statement keys
    # of a matrix answer statement ids.
    def condition_answer(id, answer)
      question = @questions[id]
      return answer if question.nil?
      return matrix_answer(question, answer) if question.matrix?
      return answer if question.options.empty?

      ids = question.options.to_h { |option| [option.key, option.id] }
      return answer.map { |value| ids.fetch(value, value) } if answer.is_a?(Array)
      return ids.fetch(answer, answer) if answer.is_a?(String)

      answer
    end

    def matrix_answer(question, answer)
      return answer unless answer.is_a?(Hash)

      ids = question.statements.to_h { |statement| [statement.key, statement.id] }
      answer.transform_keys { |key| ids.fetch(key.to_s, key.to_s) }
    end

    def next_index(page, index, seen)
      jump = page.jumps.find { |j| Conditions.match?(j['when'], seen) }
      target = jump ? jump['goto'] : page.next_target
      return nil if target == END_TARGET

      target_index = target.nil? ? index + 1 : @page_index[target]
      return nil if target_index.nil? || target_index <= index || target_index >= @pages.size

      target_index
    end
  end
end
