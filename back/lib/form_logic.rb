# frozen_string_literal: true

# One engine for survey logic. See back/lib/form_logic/README.md.
module FormLogic
  END_TARGET = 'end'

  class InvalidProgram < StandardError; end

  # fields: the form's custom fields (records or FormLogic::Field) in form order, with their
  # stored logic.
  def self.normalize(fields)
    LegacyNormalizer.new(fields).call
  end

  # Whether `compile` runs the logic in the form_logic_* rows (FormLogic::Store) instead of the
  # stored (v1) logic. Both are read and compared either way, until the rows replace it.
  READ_FROM_ROWS = false

  def self.compile(fields, logic = nil)
    fields = fields.map { |field| Field.wrap(field) }
    logic ||= form_logic(fields)
    Compiler.new(fields, logic).call
  end

  # The logic of the form the fields belong to. Fields of no saved form only have stored logic.
  def self.form_logic(fields)
    from_stored = normalize(fields).logic
    form_id = fields.filter_map(&:form_id).first
    return from_stored unless form_id

    begin
      from_rows = Store.read(form_id)
    rescue StandardError => e
      raise if READ_FROM_ROWS

      ErrorReporter.report(e, extra: { custom_form_id: form_id })
      return from_stored
    end
    report_difference(fields, form_id, from_stored, from_rows)
    READ_FROM_ROWS ? from_rows : from_stored
  end

  def self.report_difference(fields, form_id, from_stored, from_rows)
    stored_program = StoreCheck.canonical(Compiler.new(fields, from_stored).call, fields)
    rows_program = StoreCheck.canonical(Compiler.new(fields, from_rows).call, fields)
    return if stored_program == rows_program

    ErrorReporter.report_msg(
      'Survey logic rows differ from the stored logic',
      extra: { custom_form_id: form_id, stored: stored_program, rows: rows_program },
      fingerprint: ['form_logic_rows_differ', form_id]
    )
  rescue StandardError => e
    # The comparison must never break the survey.
    ErrorReporter.report(e, extra: { custom_form_id: form_id })
  end

  # answers: { field id => answer }
  def self.walk(fields, answers, logic = nil)
    SurveyWalker.new(compile(fields, logic)).walk(answers)
  end
end
