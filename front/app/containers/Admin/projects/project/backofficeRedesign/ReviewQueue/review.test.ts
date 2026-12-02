import { IFlatCustomField } from 'api/custom_fields/types';
import { IInputReviewItemData } from 'api/input_review_items/types';

import {
  addAnswers,
  addContribution,
  confidenceOf,
  contributionDraft,
  initialDraft,
  nextPendingId,
  proposalSpans,
  proposalState,
  segmentsOf,
  titleOf,
} from './review';

const field = (
  key: string,
  input_type: IFlatCustomField['input_type']
): IFlatCustomField => ({
  id: key,
  type: 'custom_field',
  key,
  input_type,
  title_multiloc: { en: `Question ${key}` },
  description_multiloc: {},
  logic: {},
  required: false,
  answers_visible_to: 'moderators',
  show_as_filter: false,
  enabled: true,
  ordering: 0,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const fields = [
  field('transport', 'select'),
  field('happiness', 'linear_scale'),
  field('story', 'multiline_text'),
  field('where', 'point'),
];

const item = (
  attributes: Partial<IInputReviewItemData['attributes']>
): IInputReviewItemData => ({
  id: 'item-1',
  type: 'input_review_item',
  attributes: {
    channel: 'whatsapp',
    kind: 'structured',
    raw_text: 'I cycle to work',
    from_label: null,
    received_at: '2026-12-01T10:00:00Z',
    status: 'pending',
    reject_reason: null,
    reject_note: null,
    ai_status: 'succeeded',
    ai_result: {},
    decisions: {},
    input_ids: [],
    reviewed_at: null,
    created_at: '2026-12-01T10:00:00Z',
    matches_answers: true,
    ...attributes,
  },
});

describe('initialDraft', () => {
  it('keeps the matched answers to questions a manager can answer', () => {
    const result = {
      answers: { transport: 'bike', where: { type: 'Point' }, story: '' },
    };

    expect(initialDraft(fields, result)).toEqual({ transport: 'bike' });
  });

  it('starts empty when AI found nothing', () => {
    expect(initialDraft(fields, {})).toEqual({});
  });
});

describe('confidenceOf', () => {
  it('is none for a question AI gave no level for', () => {
    const result = { confidence: { transport: 'high' as const } };

    expect(confidenceOf(result, 'where')).toBe('none');
    expect(confidenceOf(result, 'transport')).toBe('high');
  });
});

describe('segmentsOf', () => {
  const text = 'Hello. Fix the crossing. Open the library late.';

  it('cuts the message where passages start and end, with their proposals', () => {
    expect(
      segmentsOf(text, [
        [[7, 24]],
        [
          [25, 47],
          [0, 5],
        ],
      ])
    ).toEqual([
      { text: 'Hello', proposals: [1] },
      { text: '. ', proposals: [] },
      { text: 'Fix the crossing.', proposals: [0] },
      { text: ' ', proposals: [] },
      { text: 'Open the library late.', proposals: [1] },
    ]);
  });

  it('marks a run several proposals share with each of them', () => {
    expect(segmentsOf('abcdef', [[[0, 4]], [[2, 6]]])).toEqual([
      { text: 'ab', proposals: [0] },
      { text: 'cd', proposals: [0, 1] },
      { text: 'ef', proposals: [1] },
    ]);
  });

  it('counts an emoji as one character, as the server does', () => {
    expect(segmentsOf('🌳 shade please', [[[2, 7]]])).toEqual([
      { text: '🌳 ', proposals: [] },
      { text: 'shade', proposals: [0] },
      { text: ' please', proposals: [] },
    ]);
  });

  it('leaves out passages outside the message or empty ones', () => {
    expect(
      segmentsOf('short', [
        [
          [3, 99],
          [2, 2],
          [-1, 2],
        ],
      ])
    ).toEqual([{ text: 'short', proposals: [] }]);
  });

  it('keeps the message whole without passages', () => {
    expect(segmentsOf('no quotes', [])).toEqual([
      { text: 'no quotes', proposals: [] },
    ]);
  });
});

describe('proposals', () => {
  const contributions = [
    {
      title: 'Shade',
      text: 'Add shade',
      author_label: 'Anna',
      spans: [[0, 5]],
    },
    { title: 'Toilets', text: 'Open them', author_label: 'Mo' },
  ] satisfies IInputReviewItemData['attributes']['ai_result']['contributions'];
  const groupChat = item({
    kind: 'group_chat',
    matches_answers: false,
    ai_result: { contributions },
    decisions: {
      1: { decision: 'added', input_id: 'idea-1' },
    },
  });

  it('has a proposal per contribution, with its passages', () => {
    expect(proposalSpans(groupChat)).toEqual([[[0, 5]], []]);
  });

  it('has one proposal for matched answers', () => {
    expect(proposalSpans(item({ ai_result: { spans: [[1, 3]] } }))).toEqual([
      [[1, 3]],
    ]);
    expect(proposalSpans(item({}))).toEqual([[]]);
  });

  it('tells which proposals are decided', () => {
    expect(proposalState(groupChat, 0)).toBe('open');
    expect(proposalState(groupChat, 1)).toBe('added');
    expect(
      proposalState(item({ decisions: { 0: { decision: 'discarded' } } }), 0)
    ).toBe('discarded');
  });
});

describe('adding a contribution', () => {
  const draft = contributionDraft({
    title: ' Shade ',
    text: ' Add shade ',
    author_label: 'Anna',
  });

  it('sends the edited title and text of an idea', () => {
    expect(addContribution(2, draft, true)).toEqual({
      index: 2,
      decision: 'add',
      title: 'Shade',
      text: 'Add shade',
    });
  });

  it('sends only the text of a survey response', () => {
    expect(addContribution(0, { ...draft, title: '' }, false)).toEqual({
      index: 0,
      decision: 'add',
      text: 'Add shade',
    });
  });

  it('has nothing to send while something it needs is blank', () => {
    expect(addContribution(0, { ...draft, title: ' ' }, true)).toBeUndefined();
    expect(addContribution(0, { ...draft, text: '' }, false)).toBeUndefined();
  });
});

describe('addAnswers', () => {
  it('sends the checked answers as the only proposal', () => {
    expect(addAnswers(fields, { transport: 'car', story: '' })).toEqual({
      index: 0,
      decision: 'add',
      answers: { transport: 'car' },
    });
  });

  it('has nothing to send without answers', () => {
    expect(addAnswers(fields, {})).toBeUndefined();
  });
});

describe('nextPendingId', () => {
  const items = [
    { ...item({}), id: 'a' },
    { ...item({ status: 'approved' }), id: 'b' },
    { ...item({}), id: 'c' },
    { ...item({}), id: 'd' },
  ];

  it('moves on to the next pending item', () => {
    expect(nextPendingId(items, 'c')).toBe('d');
  });

  it('goes back to the first pending item at the end of the list', () => {
    expect(nextPendingId(items, 'd')).toBe('a');
  });

  it('has none when nothing else is pending', () => {
    expect(nextPendingId([items[0], items[1]], 'a')).toBeUndefined();
  });
});

describe('titleOf', () => {
  it("is AI's title, or the first line of the message", () => {
    expect(titleOf(item({ ai_result: { title: 'Roads' } }))).toBe('Roads');
    expect(titleOf(item({ raw_text: 'Hi there\nI cycle' }))).toBe('Hi there');
    expect(titleOf(item({ raw_text: null }))).toBeUndefined();
  });
});
