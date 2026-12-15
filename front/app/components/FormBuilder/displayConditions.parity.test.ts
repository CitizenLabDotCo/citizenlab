// Runs the fixtures that back/spec/lib/form_logic/display_parity_spec.rb also
// runs, so the form builder and the backend agree on display conditions.
import fs from 'fs';
import path from 'path';

import { ICustomFieldInputType, LogicType } from 'api/custom_fields/types';

import { Condition, Operator } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import {
  DISPLAY_OPERATORS,
  DisplayConditionError,
  NUMBER_OPERATORS,
  displayConditionError,
  logicOperators,
  pruneDisplayConditions,
} from './displayConditions';

const FIXTURE_DIR = path.resolve(
  __dirname,
  '../../../../back/spec/fixtures/form_logic/display'
);

type FixtureField = {
  id: string;
  key?: string;
  // A backend input type name, which the builder may not know.
  input_type: string;
  required?: boolean;
  enabled?: boolean;
  maximum?: number;
  options?: { id: string; key: string }[];
  matrix_statements?: { id: string; key: string }[];
  logic?: LogicType;
};

type PruningCase = {
  description: string;
  fields: FixtureField[];
  expected: Record<string, Condition | null>;
};

type ErrorCase = {
  description: string;
  fields: FixtureField[];
  field: string;
  expected: DisplayConditionError | null;
};

// The fixtures are written by hand next to the backend specs, which check
// their shape.
const fixture = <T>(name: string): T =>
  JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, `${name}.json`), 'utf8'));

const toField = (field: FixtureField) =>
  makeCustomField({
    id: field.id,
    key: field.key ?? field.id,
    // Fixture input types are backend names; unknown ones fall back to the
    // builder's default, as they would at runtime.
    input_type: field.input_type as ICustomFieldInputType,
    required: field.required ?? false,
    enabled: field.enabled ?? true,
    maximum: field.maximum,
    options: field.options?.map((option) => ({
      ...option,
      title_multiloc: {},
    })),
    matrix_statements: field.matrix_statements?.map((statement) => ({
      ...statement,
      title_multiloc: {},
    })),
    logic: field.logic ?? {},
  });

describe('display condition parity with the backend', () => {
  describe('operators.json', () => {
    const { operators, builder_display_operators, builder_number_operators } =
      fixture<{
        operators: Record<string, Operator[]>;
        builder_display_operators: Operator[];
        builder_number_operators: Operator[];
      }>('operators');

    it('offers exactly the display operators saving accepts', () => {
      expect([...DISPLAY_OPERATORS].sort()).toEqual(
        [...builder_display_operators].sort()
      );
    });

    it('offers exactly the number comparisons saving accepts', () => {
      expect([...NUMBER_OPERATORS].sort()).toEqual(
        [...builder_number_operators].sort()
      );
    });

    Object.entries(operators).forEach(([inputType, expected]) => {
      it(`${inputType} supports ${JSON.stringify(expected)}`, () => {
        expect(logicOperators(inputType as ICustomFieldInputType)).toEqual(
          expected
        );
      });
    });
  });

  describe('pruning.json', () => {
    fixture<{ cases: PruningCase[] }>('pruning').cases.forEach((testCase) => {
      it(testCase.description, () => {
        const pruned = pruneDisplayConditions(testCase.fields.map(toField));

        Object.entries(testCase.expected).forEach(([fieldId, display]) => {
          const field = pruned.find(({ id }) => id === fieldId);
          expect(field?.logic.display ?? null).toEqual(display);
        });
      });
    });
  });

  describe('errors.json', () => {
    fixture<{ cases: ErrorCase[] }>('errors').cases.forEach((testCase) => {
      it(testCase.description, () => {
        const fields = testCase.fields.map(toField);
        const field = fields.find(({ id }) => id === testCase.field);

        expect(field).toBeDefined();
        if (!field) return;
        expect(displayConditionError(field, fields) ?? null).toEqual(
          testCase.expected
        );
      });
    });
  });
});
