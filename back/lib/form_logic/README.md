# FormLogic: one engine for survey logic

Every place that evaluates survey logic runs this engine. Logic is stored as rows
(`FormLogic::Store`, below). The form builder still edits the v1 format: `CustomField#logic` is
the v1 view of the rows, and saving it goes through `LegacyNormalizer` into the rows.

## Shape

```
builder save (v1, CustomField#logic) ◀── Store.v1: rows → v1 for the API
        │
        ▼
 LegacyNormalizer ── v1 → engine logic, with the survey form's semantics, plus a report
        │
        ▼
 form_logic_* rows (Store.write! / Store.read)
        │
        ▼
 engine logic (field ids, option ids)  ◀── Validator        builder save: one error per condition
        │                               ◀── ReferenceWalker  copies, temp ids, deleted options/fields/pages
        │                               ◀── Describer        targets, unreachable pages, jumps using a question
        ▼
    Compiler ── option ids → answer keys; "end" → user fields page or end page; disabled fields out
        │
        ▼
 program (field ids) ─────────────────── sent with the public custom fields (meta.logic_program)
        │                                            │
        ▼                                            ▼
 SurveyWalker (Ruby)                        walkSurvey.ts (TS)
  results, import (SubmissionGuard)         next page, submit label, show/hide,
                                            clearing skipped answers
        └──── same fixtures: spec/fixtures/form_logic/walker/*.json ────┘
```

`InputTypeStrategy#logic_operators` says which operators each input type supports as a
condition source. The Validator uses it; it is meant to replace the hard-coded type lists.

## Storage: rows

Logic is stored in three tables, so that every page, question and option it refers to is a
foreign key (`FormLogic::Store`):

| Table | Holds |
|---|---|
| `form_logic_rules` | One rule: its owner (`page_id` for a jump, `field_id` for display/required_if, also for a page's display), `action`, `position`, `match` (all/any), and for a jump `target_page_id` or `target_end` |
| `form_logic_conditions` | The rule's conditions: `operator`, `source_field_id`, `value` (literals only) |
| `form_logic_condition_options` | The options in a condition's list |

Conditions are flat: one level of all/any per rule. Display and required_if rules on one question
combine with OR. A page's jumps run in `position` order and the first match wins; a jump without
conditions is the page default. "Any other answer" is stored as what the engine runs: `none_of` /
`contains_other_than` with the options or values that have their own rule.

Deleting what a row refers to (`Store.forget_field!`, `Store.forget_option!`): a deleted option
leaves its list, with the semantics of `ReferenceWalker.drop_option`; a jump to a deleted page ends
the survey. A condition that can no longer match (it needs an answer to a deleted question, or a
deleted option) is taken out of an `any` rule that has other conditions; otherwise the rule is
dropped.

The v1 shape is kept at the edges, until the builder writes engine logic:
- `Store.v1` reads the rows as v1 (`CustomForm#logic_by_field` keeps it per form), which
  `CustomField#logic` and the API serve. A question or page can also have a `display` key, a
  condition in the engine's format, which `LegacyNormalizer` passes on as it is. A jump with
  several conditions, and required_if rules, can't be told in v1 and are left out.
- The builder save keeps `display` on questions of every type of a form with logic, and the
  `Validator` checks it (`FormLogicService#valid_display?`).
- Assigning `CustomField#logic` and saving the field writes the form's rows
  (`Store.write_field_v1!`). The builder save writes all fields' logic at once (`Store.write_v1!`),
  once every field and option it points to exists.
- `custom_fields.logic` is hidden from the model (`ignored_columns`). `Store.write!` writes the
  v1 of the rows to it, without display conditions, so a rollback to a release that reads it
  runs the same jumps. After such
  a rollback, `single_use:sync_form_logic_rules` rebuilds the rows from it;
  `single_use:check_form_logic_rules` reports forms whose rows and column differ (`StoreCheck`).
  Run the check once after this release: it should report no form.
- The next release drops the column, with `StoreCheck` and both tasks. From then on, a rollback
  to a release before this one loses the logic.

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

The program has the same shape, but with option answer keys instead of option ids, and with
every page and question in order (see `survey_walker.rb`).

`display` shows a question or a page only when its condition matches; its source must come
before it. A hidden page is skipped with its questions: its jumps and `next` don't count, and the
walk goes on with the page after it.

## Files

| File | Role |
|---|---|
| `form_logic.rb` | `FormLogic.normalize`, `.compile`, `.walk`; take records or `Field`s |
| `field.rb` | The attributes of a custom field the engine needs (`Field.from_custom_field`, `.from_h`) |
| `conditions.rb` | 11 operators + `all`/`any`/`not`; wrong types give false, never an error |
| `survey_walker.rb` | Walks a program for one set of answers: path, visible, required, kept answers |
| `legacy_normalizer.rb` | v1 → engine logic, with a report of what it dropped or found wrong |
| `compiler.rb` | Engine logic → program |
| `validator.rb` | In-memory validation, errors with a path into the logic |
| `reference_walker.rb` | `references`, `remap`, `drop_option`, `drop_field` |
| `describer.rb` | `static_targets`, `unreachable_page_ids`, `jumps_using` |
| `submission_guard.rb` | Drops unseen answers, finds missing required ones; `:shadow` (default) or `:enforce` |
| `store.rb` | Engine logic and v1 to rows and back; `custom_fields.logic`; what happens to rows when a field or option is deleted |
| `store_check.rb` | Whether the rows give respondents the same paths as `custom_fields.logic` |
| `front/app/utils/formLogic/{types,walkSurvey}.ts` | The TS walker |

## Where the engine is used

| Place | Where | Status |
|---|---|---|
| E7 Respondent runtime | `SurveyForm/logic.ts` | `walkSurvey.ts` on the served program |
| E8 Results: who saw what | `surveys/results_generator.rb` | `SurveyWalker` per response |
| E9 Results overlay + filter | `results_with_logic_generator.rb` | Reads the compiled program |
| E10 PDF routing text | `logic_instruction_generator.rb` | Reads the compiled program |
| E11 Import required check | `idea_custom_fields_service.rb` | `SubmissionGuard` per idea |
| C1 Copy form | `idea_custom_fields_service.rb` | `ReferenceWalker.remap` |
| C4 User fields page | `user_fields_in_form_service.rb` | The Compiler sends "end" to that page; no rewrite |
| C3 Project copy, templates | `project_copy_service.rb`, template serializers | Copy the rows |
| C5 Option deletion | `custom_field_option.rb` | `Store.forget_option!`, with the semantics of `ReferenceWalker.drop_option` |
| E6 Temp ids on save | `form_logic_service.rb` | `ReferenceWalker.remap` |

Still on the v1 format, until the builder writes engine logic:

| Place | Where | Then |
|---|---|---|
| E1 Logic-tab gate | `FormBuilderSettings/index.tsx` | `logic_operators` per input type |
| E2 Rule editor | `LogicSettings/*` | Writes engine logic |
| E3 Yup target-after-source | `utils/yup/validateLogic.ts` | `Validator` |
| E4 Conflict detection | `edit/utils.ts` | Ordered first-match jumps cannot conflict; `Describer` for warnings |
| E5 BE whitelist + silent clear | `supports_logic?`, `custom_field.rb` | `logic_operators` + `Validator` error |
| E6 Structure and value validation | `form_logic_service.rb` | `Validator` |
| C2 Super-admin paste | `SuperAdmin/utils.ts` | `ReferenceWalker.remap` |

Not done: `SubmissionGuard` on idea create and update.

## Tests

- `spec/fixtures/form_logic/walker/*.json`: program + answers → path, visible, required, kept
  answers. Run by `spec/lib/form_logic/survey_walker_spec.rb` and
  `front/app/utils/formLogic/walkSurvey.test.ts`. A file can name programs once under
  `programs` and refer to them from its cases. `generated.json` is written by
  `spec/fixtures/form_logic/generate_walker_parity.rb`; regenerate it, don't edit it.
- `spec/fixtures/form_logic/legacy/*.json`: stored fields + answers → page path, through
  normalize, compile and walk (`spec/lib/form_logic/legacy_spec.rb`).
- One spec per class in `spec/lib/form_logic/`, plus `spec/lib/form_logic_spec.rb` on real
  records and `spec/lib/input_type_strategy/logic_operators_spec.rb`.
