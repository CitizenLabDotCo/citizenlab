// What the survey form does with the fields' logic: the semantics of the logic itself are
// pinned by the walker fixtures (utils/formLogic/walkSurvey.test.ts).

import { FieldLogic, Group } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';

import { convertCustomFieldsToNestedPages } from '../util';

import {
  determineNextPageNumber,
  determinePreviousPageNumber,
  getHiddenQuestionKeys,
  getVisibilityChanges,
} from './logic';

type Logic = Partial<Record<string, FieldLogic>>;

const page = (id: string, logic: Logic) =>
  makeCustomField({
    id,
    key: id,
    input_type: 'page',
    options: [],
    logic: logic[id] ?? {},
  });

// The logic refers to questions by id, the form's answers by key.
const question = (id: string, logic: Logic) =>
  makeCustomField({
    id: `${id}-id`,
    key: id,
    input_type: 'text',
    logic: logic[`${id}-id`] ?? {},
  });

const pagesWith = (logic: Logic = {}, { userPage = true } = {}) =>
  convertCustomFieldsToNestedPages([
    page('p1', logic),
    question('q1', logic),
    page('p2', logic),
    question('q2', logic),
    page('p3', logic),
    question('q3', logic),
    ...(userPage
      ? [page('user_page', logic), question('u_gender', logic)]
      : []),
    page('form_end', logic),
  ]);

const answerIs = (id: string, value: string): Group => ({
  all: [{ field: `${id}-id`, op: 'one_of', value: [value] }],
});

const jumpTo = (goto: string): Logic => ({
  p1: { jumps: [{ when: answerIs('q1', 'yes'), goto }] },
});

const nextPage = (
  logic: Logic,
  formData: Record<string, unknown>,
  currentPageIndex = 0,
  options = {}
) =>
  determineNextPageNumber({
    pages: pagesWith(logic, options),
    currentPageIndex,
    formData,
  });

describe('determineNextPageNumber', () => {
  it('goes to the following page without logic', () => {
    expect(nextPage({}, {})).toBe(1);
    expect(nextPage({}, {}, 3)).toBe(4);
  });

  it('follows a matching jump, reading the answer by question key', () => {
    expect(nextPage(jumpTo('p3'), { q1: 'yes' })).toBe(2);
    expect(nextPage(jumpTo('p3'), { q1: 'no' })).toBe(1);
    expect(nextPage(jumpTo('p3'), { 'q1-id': 'yes' })).toBe(1);
  });

  it('follows the page default when no jump matches', () => {
    const logic = {
      p1: {
        jumps: [{ when: answerIs('q1', 'yes'), goto: 'p3' }],
        next: 'user_page',
      },
    };

    expect(nextPage(logic, { q1: 'no' })).toBe(3);
    expect(nextPage(logic, { q1: 'yes' })).toBe(2);
  });

  it('follows the path from a later page', () => {
    const logic = {
      p2: { jumps: [{ when: answerIs('q2', 'yes'), goto: 'end' }] },
    };

    expect(nextPage(logic, { q2: 'yes' }, 1)).toBe(3);
    expect(nextPage(logic, { q2: 'no' }, 1)).toBe(2);
  });

  it('goes to the user fields page for the end, the end page or a page that ends the walk', () => {
    expect(nextPage(jumpTo('end'), { q1: 'yes' })).toBe(3);
    expect(nextPage(jumpTo('form_end'), { q1: 'yes' })).toBe(3);
    expect(nextPage(jumpTo('not-a-page'), { q1: 'yes' })).toBe(3);
    expect(nextPage(jumpTo('p1'), { q1: 'yes' })).toBe(3);
  });

  it('goes to the end page for the end without a user fields page', () => {
    const options = { userPage: false };

    expect(nextPage(jumpTo('end'), { q1: 'yes' }, 0, options)).toBe(3);
    expect(nextPage(jumpTo('not-a-page'), { q1: 'yes' }, 0, options)).toBe(3);
  });

  it('goes to the end page from a page that is not on the path', () => {
    expect(nextPage(jumpTo('p3'), { q1: 'yes' }, 1)).toBe(4);
  });
});

describe('getHiddenQuestionKeys', () => {
  const hidden = (logic: Logic, formData: Record<string, unknown>) =>
    getHiddenQuestionKeys({ pages: pagesWith(logic), formData });

  it('hides nothing without logic', () => {
    expect(hidden({}, {})).toEqual([]);
  });

  it('hides the questions of the pages a jump skips', () => {
    expect(hidden(jumpTo('user_page'), { q1: 'yes' })).toEqual(['q2', 'q3']);
  });

  it('follows the answers as they change', () => {
    expect(hidden(jumpTo('p3'), {})).toEqual([]);
    expect(hidden(jumpTo('p3'), { q1: 'yes' })).toEqual(['q2']);
  });

  it('hides a question whose display condition does not match', () => {
    const logic = { 'q2-id': { display: answerIs('q1', 'yes') } };

    expect(hidden(logic, { q1: 'no' })).toEqual(['q2']);
    expect(hidden(logic, { q1: 'yes' })).toEqual([]);
  });

  it('matches an option answer by the option id the logic refers to', () => {
    const pages = convertCustomFieldsToNestedPages([
      makeCustomField({
        id: 'p1',
        key: 'p1',
        input_type: 'page',
        logic: {
          jumps: [
            {
              when: {
                all: [{ field: 'q1-id', op: 'one_of', value: ['yes-id'] }],
              },
              goto: 'p3',
            },
          ],
        },
      }),
      makeCustomField({
        id: 'q1-id',
        key: 'q1',
        input_type: 'select',
        options: [{ id: 'yes-id', key: 'yes', title_multiloc: {} }],
        logic: {},
      }),
      makeCustomField({ id: 'p2', key: 'p2', input_type: 'page', logic: {} }),
      question('q2', {}),
      makeCustomField({ id: 'p3', key: 'p3', input_type: 'page', logic: {} }),
    ]);

    expect(getHiddenQuestionKeys({ pages, formData: { q1: 'yes' } })).toEqual([
      'q2',
    ]);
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

describe('getVisibilityChanges', () => {
  const questions = [question('a', {}), question('b', {}), question('c', {})];

  it('counts the questions that appeared', () => {
    expect(
      getVisibilityChanges({
        questions,
        previousVisibleIds: ['a-id'],
        visibleIds: ['a-id', 'b-id', 'c-id'],
        clearedKeys: [],
      })
    ).toEqual({ added: 2, removedAnswered: 0, removedUnanswered: 0 });
  });

  it('counts the questions that disappeared, apart from those whose answer was cleared', () => {
    expect(
      getVisibilityChanges({
        questions,
        previousVisibleIds: ['a-id', 'b-id', 'c-id'],
        visibleIds: ['a-id'],
        clearedKeys: ['b'],
      })
    ).toEqual({ added: 0, removedAnswered: 1, removedUnanswered: 1 });
  });
});
