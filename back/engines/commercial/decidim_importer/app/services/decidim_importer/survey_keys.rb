# frozen_string_literal: true

module DecidimImporter
  # Deterministic Go Vocal `CustomField` keys derived from Decidim question/option/matrix-row
  # references, shared by {Extractors::SurveysExtractor} (builds the form) and
  # {Extractors::SurveyResponsesExtractor} (builds the answers). Both must agree on a
  # reference's key so responses address the fields the form created, without threading form records
  # between the two passes.
  #
  # References come in two shapes: a bare numeric id (older) and a `decidim--forms--question--46` UID
  # (newer). Both reduce to the same trailing number, so `question--46` and `46` both key to
  # `field_46`. The result is always `/\A[a-zA-Z0-9_]+\z/`, as the `CustomField` key format requires
  # (the raw UID's dashes would be rejected).
  module SurveyKeys
    # Go Vocal's "other" option is the one keyed `other`: the form shows its text box, and keeps its
    # `<field key>_other` answer, only when that value is chosen.
    OTHER_OPTION_KEY = 'other'

    module_function

    def field_key(reference)
      "field_#{numeric_suffix(reference)}"
    end

    def option_key(reference)
      "option_#{numeric_suffix(reference)}"
    end

    # The key of a single or multiple choice question's option: `other` for the question's other
    # option, else as {option_key}.
    def choice_option_key(question, reference)
      other = other_option(question)
      return OTHER_OPTION_KEY if other && numeric_suffix(other['id']) == numeric_suffix(reference)

      option_key(reference)
    end

    # The answer option that becomes the field's "other" option: the first one with `free_text` (Decidim
    # asks for a text with it). Go Vocal has one per field, so any further ones stay plain options.
    def other_option(question)
      Array(question['answer_options']).find { |option| Parsing.truthy?(option['free_text']) }
    end

    def statement_key(reference)
      "statement_#{numeric_suffix(reference)}"
    end

    # The trailing number of a reference: `decidim--forms--question--46` → `46`, `46` → `46`.
    def numeric_suffix(reference)
      reference.to_s.split('--').last
    end
  end
end
