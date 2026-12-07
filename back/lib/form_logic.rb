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

  def self.compile(fields, logic = nil)
    fields = fields.map { |field| engine_field(field, with_logic: logic.nil?) }
    logic ||= form_logic(fields)
    Compiler.new(fields, logic).call
  end

  # The logic of a record of a saved form is not needed here: `form_logic` reads the rows.
  def self.engine_field(field, with_logic:)
    return field if field.is_a?(Field)

    saved_form = field.resource_type == 'CustomForm' && field.resource_id
    with_logic && !saved_form ? Field.from_custom_field(field) : Field.from_custom_field(field, logic: {})
  end
  private_class_method :engine_field

  # The logic of a saved form is in its rows. Fields of no saved form carry their own.
  def self.form_logic(fields)
    form_id = fields.filter_map(&:form_id).first
    form_id ? Store.read(form_id) : normalize(fields).logic
  end

  # answers: { field id => answer }
  def self.walk(fields, answers, logic = nil)
    SurveyWalker.new(compile(fields, logic)).walk(answers)
  end
end
