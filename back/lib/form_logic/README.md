# FormLogic: one engine for survey logic

Every place that evaluates survey logic runs this engine. Logic has one format, the engine
logic of each page and question (`CustomField#logic`), stored as rows (`FormLogic::Store`,
below). The form builder, the API, the MCP server, the respondent form, the results and the
imports all use it as is.

## Shape

```
builder save (CustomField#logic) ── Pruner: drops deleted options, values off the scale, …
        │                             Validator
        ▼
 form_logic_* rows (Store.write! / Store.read; CustomField#logic for the API)
        │
        ▼
 engine logic (field ids, option ids)  ◀── Validator        builder save: one error per condition
        │                               ◀── ReferenceWalker  copies, deleted options/fields/pages
        │                               ◀── Describer        targets, unreachable pages, jumps using a question
        │
        ├──────────────────────────────────── each field's logic, served with the custom fields
        ▼                                            ▼
 SurveyWalker (Ruby)                        walkSurvey.ts (TS)
  results, import (SubmissionGuard),        next page, submit label, show/hide,
  printed instructions                      clearing skipped answers
        └──── same fixtures: spec/fixtures/form_logic/walker/*.json ────┘
```

Both walkers take the fields in form order, each with its logic and options, and work out the
rest themselves: disabled fields are left out, "end" goes to the user fields page when there is
one, a jump on a question that isn't in the form never matches, and an answer's option keys are
looked up to option ids before a condition is checked (see `survey_walker.rb`). A condition on
a matrix question names one of its statements (`{ field, statement, op, value }`, a statement id)
and checks that statement's scale answer; a matrix answer's statement keys are looked up to
statement ids the same way. Respondents get
no rules on questions they are not shown.

New options and statements get their id from the client, like new fields, so logic refers to them by id from
the start and is never remapped on save.

`operators.json` defines the operators once for the backend and the frontend: every operator,
the ones each input type supports as a condition source (`InputTypeStrategy#logic_operators`,
which the Validator uses), and the ones the form builder offers, which are the only ones saving
accepts. `FormLogic::Conditions` reads it. The frontend keeps a copy in
`front/app/utils/formLogic/operators.json`: after changing this file, run
`npm run sync-logic-operators` in `front/` (`operators.test.ts` fails until the two match).

## Storage: rows

Logic is stored in three tables, so that every page, question and option it refers to is a
foreign key (`FormLogic::Store`):

| Table | Holds |
|---|---|
| `form_logic_jumps` | A jump of a page: `page_id`, `position`, `match` (all/any), `target_page_id` or `target_end` |
| `form_logic_field_rules` | The `display` of a page or question, or the `required_if` of a question: `field_id`, `action`, `match` (all/any). One per field and action |
| `form_logic_conditions` | The conditions of a jump (`jump_id`) or a field rule (`field_rule_id`): `operator`, `source_field_id`, `source_statement_id` (matrix only), `value` (literals only) |
| `form_logic_condition_options` | The options in a condition's list |

Conditions are flat: one level of all/any per jump or field rule. A page's jumps run in `position` order and the first match wins; a jump without
conditions is the page default. "Any other answer" is stored as what the engine runs: `none_of` /
`contains_other_than` with the options or values that have their own rule.

Deleting what a row refers to (`Store.forget_field!`, `Store.forget_statement!`, `Store.forget_option!`): a deleted option
leaves its list, with the semantics of `ReferenceWalker.drop_option`; a jump to a deleted page ends
the survey. A rule with a condition that uses a deleted question or statement, or that can no
longer match because of a deleted option, is dropped as a whole, `all` and `any` alike, as the
`Pruner` and the form builder do.

`Store.read` gives the rows as engine logic per page and question (`CustomForm#logic_by_field`
keeps it per form), which `CustomField#logic` and the API serve. A jump to the end page reads as
`"end"`. Logic is only saved by the builder save (`UpdateAllService`), which writes all fields'
logic at once (`Store.write!`), once every field and option it points to exists. There a page has
jumps, `next` and `display`, and a question has `display`. Assigning `CustomField#logic` only
changes that object in memory (used for unsaved copies); saving the field doesn't store it.

Project copies and tenant templates copy the rows.

## Engine logic (in memory)

```jsonc
// page
{ "display": Cond, "jumps": [{ "when": Cond, "goto": "<page id>" | "end" }], "next": "<page id>" | "end" }
// question
{ "display": Cond, "required_if": Cond }
// Cond
{ "all": [Cond] } | { "any": [Cond] } | { "not": Cond }
| { "field": "<question id>", "op": "<operator>", "value": [<option ids>] | <number> }
```

The engine reads and walks any `Cond`, but `not` and a group in a group are not supported for
now: the `Validator` only lets a single condition or one `all`/`any` list of single conditions
through, for every caller (builder, API, MCP). Saving also limits a list to 20 conditions, as the
form builder does. Supporting more means changing storage, the form builder and those checks
together, so that what the builder can create and what saving accepts always match.

A page's jumps only use questions on that page, and go to a later page. Saving drops a jump on a
question that is on another page (`Pruner`), for instance after the question moved.

`display` shows a question or a page only when its condition matches; its source must come
before it. A hidden page is skipped with its questions: its jumps and `next` don't count, and the
walk goes on with the page after it.

## Files

| File | Role |
|---|---|
| `form_logic.rb` | `FormLogic.walker`, `.walk`; take records or `Field`s |
| `field.rb` | The attributes of a custom field the engine needs (`Field.from_custom_field`, `.from_h`) |
| `operators.json` | The operators, per input type and as the builder offers them; copied to the frontend |
| `conditions.rb` | Evaluates the operators + `all`/`any`/`not`; wrong types give false, never an error |
| `survey_walker.rb` | Walks the fields and their logic for one set of answers: path, visible, required, kept answers |
| `pruner.rb` | Before a builder save: drops answers and questions the logic can no longer apply to |
| `validator.rb` | In-memory validation, errors with a path into the logic |
| `reference_walker.rb` | `references`, `remap`, `drop_option`, `drop_field` |
| `describer.rb` | `static_targets`, `unreachable_page_ids`, `jumps_using` |
| `submission_guard.rb` | Drops unseen answers, finds missing required ones; `:shadow` (default) or `:enforce` |
| `store.rb` | Engine logic to rows and back; what happens to rows when a field or option is deleted |
| `front/app/utils/formLogic/{types,walkSurvey}.ts` | The TS walker |

## Where the engine is used

| Place | Where | Status |
|---|---|---|
| E7 Respondent runtime | `SurveyForm/logic.ts` | `walkSurvey.ts` on the served fields |
| E8 Results: who saw what | `surveys/results_generator.rb` | `SurveyWalker` per response |
| E9 Results overlay + filter | `results_with_logic_generator.rb` | `SurveyWalker#pages`, `#matching_jump` |
| E10 PDF routing text | `logic_instruction_generator.rb` | `SurveyWalker#pages`, `#matching_jump` |
| E11 Import required check | `idea_custom_fields_service.rb` | `SubmissionGuard` per idea |
| C1 Copy form | `idea_custom_fields_service.rb` | `ReferenceWalker.remap` |
| C4 User fields page | `user_fields_in_form_service.rb` | The walkers send "end" to that page; no rewrite |
| C3 Project copy, templates | `project_copy_service.rb`, template serializers | Copy the rows |
| C5 Option deletion | `custom_field_option.rb` | `Store.forget_option!`, with the semantics of `ReferenceWalker.drop_option` |
| E6 Builder save | `update_all_service.rb` | `Pruner`, `Validator` |

The builder keeps today's per-question view ("if this answer, go to that page"): it reads and
writes a page's jumps through `components/FormBuilder/edit/logic.ts`.

Not done: `SubmissionGuard` on idea create and update.

## Tests

- `spec/fixtures/form_logic/walker/*.json`: form (fields with their logic) + answers → path,
  visible, required, kept answers. Run by `spec/lib/form_logic/survey_walker_spec.rb` and
  `front/app/utils/formLogic/walkSurvey.test.ts`. A file can name forms once under `forms` and
  refer to them from its cases. `generated.json` is written by
  `spec/fixtures/form_logic/generate_walker_parity.rb`; regenerate it, don't edit it.
- `spec/fixtures/form_logic/display/*.json`: how display conditions are pruned, and which are
  wrong. The form builder repeats these rules in
  `front/app/components/FormBuilder/displayConditions.ts`, so both
  `spec/lib/form_logic/display_parity_spec.rb` and `displayConditions.parity.test.ts` run them.
  Change a rule on both sides and add a case here.
- One spec per class in `spec/lib/form_logic/`, plus `spec/lib/form_logic_spec.rb` on real
  records and `spec/lib/input_type_strategy/logic_operators_spec.rb`.
