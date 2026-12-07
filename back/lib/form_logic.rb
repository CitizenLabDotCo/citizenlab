# frozen_string_literal: true

# One engine for survey logic. See back/lib/form_logic/README.md.
module FormLogic
  END_TARGET = 'end'

  class InvalidProgram < StandardError; end

  def self.walker(fields, logic = nil)
    fields = fields.map { |field| engine_field(field, with_logic: logic.nil?) }
    SurveyWalker.new(fields, logic || form_logic(fields))
  end

  def self.compile(fields)
    fields = fields.map { |field| engine_field(field, with_logic: true) }
    Compiler.new(fields, form_logic(fields)).call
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
    return Store.read(form_id) if form_id

    fields.each_with_object({}) { |field, logic| logic[field.id] = field.logic if field.logic.present? }
  end

  # answers: { field id => answer }
  def self.walk(fields, answers, logic = nil)
    walker(fields, logic).walk(answers)
  end
end
