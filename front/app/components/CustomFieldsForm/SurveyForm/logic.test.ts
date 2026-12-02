// What the survey form does with the logic program: the semantics of the program itself are
// pinned by the walker fixtures (utils/formLogic/walkSurvey.test.ts), and how stored logic
// compiles into a program by back/spec/lib/form_logic.
import { Condition, Program } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import { convertCustomFieldsToNestedPages } from '../util';

import {
  determineNextPageNumber,
  determinePreviousPageNumber,
  getHiddenQuestionKeys,
} from './logic';

const page = (id: string) =>
  makeCustomField({ id, key: id, input_type: 'page', options: [] });

// The program refers to questions by id, the form's answers by key.
const question = (id: string) =>
  makeCustomField({ id: `${id}-id`, key: id, input_type: 'text' });

const pages = convertCustomFieldsToNestedPages([
  page('p1'),
  question('q1'),
  page('p2'),
  question('q2'),
  page('p3'),
  question('q3'),
  page('user_page'),
  question('u_gender'),
  page('form_end'),
]);

const answerIs = (id: string, value: string): Condition => ({
  field: `${id}-id`,
  op: 'one_of',
  value: [value],
});

const program = ({
  p1 = {},
  p2 = {},
  fields = {},
}: {
  p1?: Partial<Program['pages'][number]>;
  p2?: Partial<Program['pages'][number]>;
  fields?: Program['fields'];
} = {}): Program => ({
  pages: [
    { id: 'p1', fields: ['q1-id'], ...p1 },
    { id: 'p2', fields: ['q2-id'], ...p2 },
    { id: 'p3', fields: ['q3-id'] },
    { id: 'user_page', fields: ['u_gender-id'] },
    { id: 'form_end', fields: [] },
  ],
  fields,
});

const jumpTo = (goto: string) =>
  program({ p1: { jumps: [{ when: answerIs('q1', 'yes'), goto }] } });

const nextPage = (
  logicProgram: Program | undefined,
  formData: Record<string, unknown>,
  currentPageIndex = 0
) =>
  determineNextPageNumber({
    pages,
    program: logicProgram,
    currentPageIndex,
    formData,
  });

describe('determineNextPageNumber', () => {
  it('goes to the following page without a program', () => {
    expect(nextPage(undefined, {})).toBe(1);
    expect(nextPage(undefined, {}, 3)).toBe(4);
  });

  it('follows a matching jump, reading the answer by question key', () => {
    expect(nextPage(jumpTo('p3'), { q1: 'yes' })).toBe(2);
    expect(nextPage(jumpTo('p3'), { q1: 'no' })).toBe(1);
    expect(nextPage(jumpTo('p3'), { 'q1-id': 'yes' })).toBe(1);
  });

  it('follows the page default when no jump matches', () => {
    const logicProgram = program({
      p1: {
        jumps: [{ when: answerIs('q1', 'yes'), goto: 'p3' }],
        next: 'user_page',
      },
    });

    expect(nextPage(logicProgram, { q1: 'no' })).toBe(3);
    expect(nextPage(logicProgram, { q1: 'yes' })).toBe(2);
  });

  it('follows the path from a later page', () => {
    const logicProgram = program({
      p2: { jumps: [{ when: answerIs('q2', 'yes'), goto: 'form_end' }] },
    });

    expect(nextPage(logicProgram, { q2: 'yes' }, 1)).toBe(4);
    expect(nextPage(logicProgram, { q2: 'no' }, 1)).toBe(2);
  });

  it('goes to the end page when the path ends on the current page', () => {
    expect(nextPage(jumpTo('not-a-page'), { q1: 'yes' })).toBe(4);
    expect(nextPage(jumpTo('p1'), { q1: 'yes' })).toBe(4);
    expect(nextPage(jumpTo('end'), { q1: 'yes' })).toBe(4);
  });

  it('can jump to a user fields page placed before the end page', () => {
    expect(nextPage(jumpTo('user_page'), { q1: 'yes' })).toBe(3);
  });

  it('goes to the end page from a page that is not on the path', () => {
    expect(nextPage(jumpTo('p3'), { q1: 'yes' }, 1)).toBe(4);
  });
});

describe('getHiddenQuestionKeys', () => {
  it('hides nothing without a program', () => {
    expect(getHiddenQuestionKeys({ pages, formData: {} })).toEqual([]);
  });

  it('hides the questions of the pages a jump skips', () => {
    expect(
      getHiddenQuestionKeys({
        pages,
        program: jumpTo('user_page'),
        formData: { q1: 'yes' },
      })
    ).toEqual(['q2', 'q3']);
  });

  it('follows the answers as they change', () => {
    const logicProgram = jumpTo('p3');

    expect(
      getHiddenQuestionKeys({ pages, program: logicProgram, formData: {} })
    ).toEqual([]);
    expect(
      getHiddenQuestionKeys({
        pages,
        program: logicProgram,
        formData: { q1: 'yes' },
      })
    ).toEqual(['q2']);
  });

  it('hides a question whose display condition does not match', () => {
    const logicProgram = program({
      fields: { 'q2-id': { display: answerIs('q1', 'yes') } },
    });

    expect(
      getHiddenQuestionKeys({
        pages,
        program: logicProgram,
        formData: { q1: 'no' },
      })
    ).toEqual(['q2']);
    expect(
      getHiddenQuestionKeys({
        pages,
        program: logicProgram,
        formData: { q1: 'yes' },
      })
    ).toEqual([]);
  });
});

describe('determinePreviousPageNumber', () => {
  it('should use navigation history when available', () => {
    // Simulate a path where user went from page 0 -> page 2 -> page 1 (through conditional logic)
    const userNavigationHistory = [0, 2, 1];
    const currentPageIndex = 1; // Currently on page 1

    const previousPageIndex = determinePreviousPageNumber({
      userNavigationHistory,
      currentPageIndex,
    });

    // Should return page 2 (the previous page in history), not page 0 (sequential previous)
    expect(previousPageIndex).toBe(2);
  });

  it('should fallback to logic-based approach when current page not in history', () => {
    const userNavigationHistory = [0, 2]; // History doesn't include current page
    const currentPageIndex = 1;

    const previousPageIndex = determinePreviousPageNumber({
      userNavigationHistory,
      currentPageIndex,
    });

    // Should fallback to original logic
    expect(previousPageIndex).toBe(0);
  });

  it('should fallback to logic-based approach when history has only one page', () => {
    const userNavigationHistory = [1]; // Only current page in history
    const currentPageIndex = 1;

    const previousPageIndex = determinePreviousPageNumber({
      userNavigationHistory,
      currentPageIndex,
    });

    // Should fallback to original logic
    expect(previousPageIndex).toBe(0);
  });

  it('should handle complex navigation paths correctly', () => {
    // Simulate: page 0 -> page 3 -> page 1 -> page 2 -> page 4
    const userNavigationHistory = [0, 3, 1, 2, 4];
    const currentPageIndex = 4;

    const previousPageIndex = determinePreviousPageNumber({
      userNavigationHistory,
      currentPageIndex,
    });

    // Should return page 2 (the actual previous page in user's path)
    expect(previousPageIndex).toBe(2);
  });

  it('should handle multiple visits to the same page', () => {
    // Simulate: page 0 -> page 1 -> page 2 -> page 1 (user went back and forth)
    const userNavigationHistory = [0, 1, 2, 1];
    const currentPageIndex = 1;

    const previousPageIndex = determinePreviousPageNumber({
      userNavigationHistory,
      currentPageIndex,
    });

    // Should return page 2 (the most recent previous page in history)
    expect(previousPageIndex).toBe(2);
  });
});
