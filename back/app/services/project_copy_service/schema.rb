# frozen_string_literal: true

class ProjectCopyService
  # The models and attributes that make up a project template, with how the export gets
  # the value of each attribute:
  # - `:column`: the value of the record's attribute of the same name.
  # - `:timestamp`: the same, shifted along with the other dates of the project.
  # - `{ ref: name }`: the exported record that the `<attribute>_id` column points to.
  #   `name` is the name the export stores those records under.
  module Schema
    ATTRIBUTES = {
      'polls/option' => {
        'question_ref' => { ref: :poll_question },
        'title_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      }
    }.freeze
  end
end
