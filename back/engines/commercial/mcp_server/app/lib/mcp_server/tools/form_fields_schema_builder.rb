# frozen_string_literal: true

# Builds the JSON Schema for form fields. get_form_fields (output) and
# replace_form_fields (input) use the same schema, so a fetched payload can be
# echoed back as-is. Some keys only make sense in one direction; they are still
# declared, just marked: `readOnly: true` = set by the server, ignored when sent
# back; `writeOnly: true` = input-only, never present in responses.
class McpServer::Tools::FormFieldsSchemaBuilder
  # `created_at`/`updated_at` are null for default forms (fields returned from
  # `default_fields` are unsaved `CustomField.new(...)` objects).
  TIMESTAMP_PROPERTIES = {
    created_at: { type: %w[string null], readOnly: true, description: 'ISO 8601 timestamp.' },
    updated_at: { type: %w[string null], readOnly: true, description: 'ISO 8601 timestamp.' }
  }.freeze

  def field_schema
    @field_schema ||= {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: <<~DESC.squish
            UUID. Identifies the field to update. A new field is created with the id it's given:
            generate a new lowercase UUID to reference it from logic rules (e.g. a new page), or omit it.
          DESC
        },
        **field_properties,
        options: { type: 'array', items: option_schema },
        matrix_statements: { type: 'array', items: matrix_statement_schema }
      },
      additionalProperties: false
    }
  end

  def option_schema
    @option_schema ||= {
      type: 'object',
      properties: {
        **id_properties,
        **TIMESTAMP_PROPERTIES,
        key: { type: 'string' },
        ordering: { type: 'integer' },
        title_multiloc: multiloc_schema,
        image_id: {
          type: %w[string null],
          description: <<~DESC.squish
            ID of an existing CustomFieldOptionImage. Only for multiselect_image
            options. There is currently no MCP tool to create option images; the
            only valid values are IDs already present on options (as seen in
            `get_form_fields` output). Omit or pass null for new options.
          DESC
        },
        other: {
          type: 'boolean',
          description: 'Marks this as the "Other" free-text fallback option.'
        }
      },
      additionalProperties: false
    }
  end

  def matrix_statement_schema
    @matrix_statement_schema ||= {
      type: 'object',
      properties: {
        **id_properties,
        **TIMESTAMP_PROPERTIES,
        key: { type: 'string' },
        ordering: { type: 'integer' },
        title_multiloc: multiloc_schema
      },
      additionalProperties: false
    }
  end

  private

  def multiloc_schema
    @multiloc_schema ||= {
      type: 'object',
      description: 'Localized text. An object mapping locale codes to their translations. ' \
                   'Keys must be locales that are active on the platform.',
      additionalProperties: { type: 'string' }
    }
  end

  def id_properties
    {
      id: {
        type: 'string',
        description: <<~DESC.squish
          UUID. Identifies the record to update. A new record is created with the id it's
          given: generate a new lowercase UUID to reference it from logic, or omit it.
        DESC
      }
    }
  end

  def field_properties
    @field_properties ||= {
      # nil only when the parent CustomForm itself was never saved (a never-touched
      # form, before its first save).
      resource_id: {
        type: %w[string null],
        readOnly: true,
        description: 'UUID of the parent CustomForm.'
      },
      code: {
        type: %w[string null],
        # Also includes user-profile codes, but it should not be a problem. They just
        # won't show up in responses.
        enum: [*CustomField::CODES, nil],
        description: <<~DESC.squish
          Reserved code for built-in fields. On existing fields, echo the code received 
          from get_form_fields or omit it. When creating a new field, use null.
        DESC
      },
      key: {
        type: %w[string null],
        description: <<~DESC.squish
          Stable slug. Auto-generated from title if omitted on new fields; echo it back
          unchanged on existing fields (community-monitor pages and the form_end page
          carry keys). May be null on plain page breaks.
        DESC
      },
      input_type: {
        type: 'string',
        description: <<~DESC,
          Field type. Each participation method allows a specific set of input_types
          for new (custom) fields:

          - native_survey: page, number, linear_scale, rating, text, multiline_text,
            select, multiselect, multiselect_image, file_upload, shapefile_upload,
            line, polygon, multipoint, ranking, matrix_linear_scale,
            sentiment_linear_scale
          - ideation: page, number, linear_scale, rating, text, multiline_text,
            select, multiselect, multiselect_image, ranking, sentiment_linear_scale,
            matrix_linear_scale
          - community_monitor_survey: page, sentiment_linear_scale

          The types text_multiloc, html_multiloc, image_files, files, topic_ids, and
          cosponsor_ids are reserved for built-in fields (identified by a non-null
          `code`) and cannot be used for new fields.

          Existing native_survey fields can still have the type point. Echo it back
          unchanged, but use multipoint with select_count_enabled true and
          maximum_select_count 1 for a new single-location question.
        DESC
        enum: %w[
          page number linear_scale rating text multiline_text select multiselect
          multiselect_image file_upload shapefile_upload point line polygon multipoint
          ranking matrix_linear_scale sentiment_linear_scale

          text_multiloc html_multiloc image_files files topic_ids
        ]
      },
      title_multiloc: multiloc_schema,
      description_multiloc: { **multiloc_schema, description: 'Localized HTML. On output, embedded image references are resolved to URLs.' },
      required: { type: 'boolean' },
      enabled: { type: 'boolean' },
      # null only for the form_end page on a default (unsaved) form.
      ordering: {
        type: %w[integer null],
        description: 'Position in the form.'
      },
      random_option_ordering: {
        type: 'boolean',
        description: <<~DESC.squish
          Only for select / multiselect / multiselect_image / ranking. When true, the
          order of options is randomized each time they are displayed ("Other" stays at
          the bottom).
        DESC
      },
      include_in_printed_form: {
        type: 'boolean',
        description: 'Whether the field appears on the printed PDF version of the form.'
      },
      answers_visible_to: {
        type: 'string',
        enum: CustomField.answers_visible_tos.keys,
        description: <<~DESC.squish
          Who can see the answers: `public` or `moderators` (default). Can only be set
          on custom questions of an ideation form.
        DESC
      },
      logic: {
        type: 'object',
        description: <<~DESC.squish
          Branching logic and display conditions. Native survey only. To keep a field's logic,
          leave `logic` out or send back what `get_form_fields` returned: a field sent with
          other logic, or `{}`, loses its own.

          Shape on pages:
          { "display": <condition>, "jumps": [{ "when": <condition>, "goto": "<page_id>|end" }],
          "next": "<page_id>|end" }. Shape on questions: { "display": <condition> }. Every key
          is optional.

          The jumps run in order and the first one whose condition matches decides the next page;
          if none matches, `next` does; without `next`, the following page comes next. A jump
          starts from a question on the page itself, to a later page.

          `display` shows the question or page only to respondents whose answers match it.
          A hidden question is never required and its answer isn't saved; a hidden page is
          skipped with its questions, and its jumps and `next` don't count. The condition uses
          a question before the field (for a page, a question on an earlier page); the end page
          can't have one. It is only saved when the platform has the advanced survey logic
          feature; otherwise it is dropped on save. Each condition takes one of the forms the
          form builder shows: select `one_of` or `none_of` (answered, but not with any of these; never
          matches an unanswered question) with a list of option ids; multiselect
          and multiselect_image `contains_any`, `contains_all` or `none_of` (answered, but
          none of these ticked) with a list of option ids;
          linear_scale, rating and sentiment_linear_scale `one_of` or `none_of` with a list of
          numbers from 1 to `maximum`; number `eq`, `gt`, `gte`, `lt` or `lte` with a single
          number (decimals and negative numbers allowed); any question but a checkbox `present`
          (answered) or `absent` (not answered), without a value. A condition on a
          matrix_linear_scale is on one of its statements: add "statement": "<statement_id>",
          then it works like a linear_scale; the whole matrix can't be a condition.

          A jump's condition is one { "field": "<question_id>", "op": "<operator>", "value": ... }, in
          one of the forms the form builder shows. Select: `one_of` with a list of exactly one
          option id (that answer), or `none_of` with a list of option ids (any other answer).
          Linear_scale, rating and sentiment_linear_scale: `eq` with a number from 1 to
          `maximum` (that answer), or
          `none_of` with a list of such numbers (any other answer). Number: `eq`, `gt`, `gte`,
          `lt` or `lte` with a single number; these can overlap, and the first jump in the list
          that matches wins. Any of them: `present` (any answer) or `absent` (no answer), without
          a value. Matrix_linear_scale: like a linear_scale, on one statement named by
          "statement": "<statement_id>". Jumps on sentiment_linear_scale, number and
          matrix_linear_scale are only saved with the advanced survey logic feature; otherwise
          they are dropped on save.
          Older multiselect questions that
          already have jumps keep supporting them, with `contains_any` (one option) and
          `contains_other_than` in place of `one_of` and `none_of`; other multiselects can't
          have jumps. Other operators are refused.

          Both a jump and `display` can instead combine 2 to 20 such conditions:
          { "all": [<condition>, ...] } matches when every one does, { "any": [<condition>, ...] }
          when at least one does. A jump's conditions all use questions on its page. Only one
          level: a group inside a group, and `not`, are refused. Jumps with a group are only
          saved with the advanced survey logic feature; otherwise they are dropped on save.

          A new page, option or statement is referenced by the id it's created with. Options and
          statements that no longer exist, values off the scale and a jump on `absent` for a required question are
          dropped on save, and so is a jump on a question that isn't on the jump's page (for
          instance after the question moved to another page). When one condition of a group is
          dropped, its whole jump or `display` is dropped.
        DESC
      },

      # Page-only
      page_layout: {
        type: 'string',
        enum: %w[default map],
        description: <<~DESC.squish
          Only for page. `default` is a plain page break. `map` renders the page with an
          interactive map background, referenced via `map_config_id`.
        DESC
      },
      page_button_link: {
        type: %w[string null],
        description: 'Only for the form_end page. URL the call-to-action button navigates to after submission.'
      },
      page_button_label_multiloc: {
        **multiloc_schema,
        description: 'Only for the form_end page. Label for the call-to-action button.'
      },

      # Select / multiselect family
      dropdown_layout: { type: 'boolean', description: 'Only for select / multiselect. Render as a dropdown rather than radio buttons / checkboxes.' },
      select_count_enabled: { type: 'boolean', description: 'Only for multiselect / multiselect_image / multipoint. Enable min/max select-count enforcement.' },
      minimum_select_count: { type: %w[integer null] },
      maximum_select_count: { type: %w[integer null] },

      # Sentiment
      ask_follow_up: {
        type: 'boolean',
        description: <<~DESC.squish
          Only for sentiment_linear_scale. When true, the participant gets a free-text
          follow-up input after selecting their sentiment.
        DESC
      },
      question_category: {
        type: %w[string null],
        enum: [*CustomField::QUESTION_CATEGORIES, nil],
        description: <<~DESC.squish
          Community monitor only — any other participation method must omit it (validation
          rejects it there). Reporting category the question is grouped under. Echo it back
          unchanged for built-in questions; set it on a custom question to group it, or
          omit it to report the question under 'Other'.
        DESC
      },

      # Scale family
      maximum: {
        type: 'integer',
        minimum: CustomField::LINEAR_SCALE_MAX_RANGE.min,
        maximum: CustomField::LINEAR_SCALE_MAX_RANGE.max,
        description: <<~DESC.squish
          Only for linear_scale / rating / sentiment_linear_scale / matrix_linear_scale.
          The scale runs from 1 to this value; label slots beyond it are ignored. Set
          labels for the slots in use using `linear_scale_label_<n>_multiloc` attributes.
        DESC
      },
      linear_scale_label_1_multiloc: multiloc_schema,
      linear_scale_label_2_multiloc: multiloc_schema,
      linear_scale_label_3_multiloc: multiloc_schema,
      linear_scale_label_4_multiloc: multiloc_schema,
      linear_scale_label_5_multiloc: multiloc_schema,
      linear_scale_label_6_multiloc: multiloc_schema,
      linear_scale_label_7_multiloc: multiloc_schema,
      linear_scale_label_8_multiloc: multiloc_schema,
      linear_scale_label_9_multiloc: multiloc_schema,
      linear_scale_label_10_multiloc: multiloc_schema,
      linear_scale_label_11_multiloc: multiloc_schema,

      # Text family
      min_characters: { type: %w[integer null], description: 'Only for text / multiline_text.' },
      max_characters: { type: %w[integer null], description: 'Only for text / multiline_text.' },

      # Geographic
      map_config_id: {
        type: %w[string null],
        description: <<~DESC.squish
          Only for point / line / polygon / multipoint, and for map-layout pages. UUID of
          an existing CustomMaps::MapConfig. Must reference a MapConfig that already exists.
        DESC
      },

      **TIMESTAMP_PROPERTIES
    }
  end
end
