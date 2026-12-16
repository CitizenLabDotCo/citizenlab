import fs from 'fs';
import path from 'path';

import {
  BUILDER_NUMBER_OPERATORS,
  BUILDER_OPERATORS,
  operatorsFor,
} from './operators';
import definition from './operators.json';
import { Operator } from './types';
import { matches } from './walkSurvey';

describe('operators.json', () => {
  it("is the same as the backend's (npm run sync-logic-operators)", () => {
    const backend = path.resolve(
      __dirname,
      '../../../../back/lib/form_logic/operators.json'
    );
    expect(JSON.parse(fs.readFileSync(backend, 'utf8'))).toEqual(definition);
  });

  it('only uses operators the walker evaluates', () => {
    const used = [
      ...BUILDER_OPERATORS,
      ...BUILDER_NUMBER_OPERATORS,
      ...definition.valueless,
      ...definition.lists,
      ...definition.excluding,
      ...definition.comparisons,
      ...definition.other_input_types,
      ...definition.by_input_type.flatMap(({ operators }) => operators),
    ];
    expect(used.filter((op) => !definition.operators.includes(op))).toEqual([]);
    (definition.operators as Operator[]).forEach((op) => {
      expect(() => matches({ all: [{ field: 'q', op }] }, {})).not.toThrow();
    });
  });

  it('gives the operators of an input type, or those of every other type', () => {
    expect(operatorsFor('select')).toEqual([
      'one_of',
      'none_of',
      'present',
      'absent',
    ]);
    expect(operatorsFor('page')).toEqual([]);
    expect(operatorsFor('text')).toEqual(definition.other_input_types);
  });
});
