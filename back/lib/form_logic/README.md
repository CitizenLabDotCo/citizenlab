# FormLogic: one engine for survey logic

Every place that evaluates survey logic runs this engine. Logic is still stored in the v1
format (`custom_fields.logic`), which the form builder edits; `LegacyNormalizer` reads it.

## Shape

```
stored logic (custom_fields.logic, v1)
        │
        ▼
 LegacyNormalizer ── v1 → engine logic, with the survey form's semantics, plus a report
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

## Engine logic (in memory; how it is stored is not decided yet)

```jsonc
// page
{ "jumps": [{ "when": Cond, "goto": "<page id>" | "end" }], "next": "<page id>" | "end" }
// question
{ "display": Cond, "required_if": Cond }
// Cond
{ "all": [Cond] } | { "any": [Cond] } | { "not": Cond }
| { "field": "<question id>", "op": "<operator>", "value": [<option ids>] | <number> }
```

The program has the same shape, but with option answer keys instead of option ids, and with
every page and question in order (see `survey_walker.rb`).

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
| C5 Option deletion | `custom_fields/options/destroy_service.rb` | `ReferenceWalker.drop_option` |
| E6 Temp ids on save | `form_logic_service.rb` | `ReferenceWalker.remap` |

Still on the v1 format, until logic is stored in the engine's format:

| Place | Where | Then |
|---|---|---|
| E1 Logic-tab gate | `FormBuilderSettings/index.tsx` | `logic_operators` per input type |
| E2 Rule editor | `LogicSettings/*` | Writes engine logic |
| E3 Yup target-after-source | `utils/yup/validateLogic.ts` | `Validator` |
| E4 Conflict detection | `edit/utils.ts` | Ordered first-match jumps cannot conflict; `Describer` for warnings |
| E5 BE whitelist + silent clear | `supports_logic?`, `custom_field.rb` | `logic_operators` + `Validator` error |
| E6 Structure and value validation | `form_logic_service.rb` | `Validator` |
| C2 Super-admin paste | `SuperAdmin/utils.ts` | `ReferenceWalker.remap` |

Not done: C3 project copy and templates (they leave logic out), and `SubmissionGuard` on idea
create and update.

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
