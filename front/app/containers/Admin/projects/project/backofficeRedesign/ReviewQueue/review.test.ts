import { IFlatCustomField } from 'api/custom_fields/types';
import { IInputReviewItemData } from 'api/input_review_items/types';

import {
  approvalFor,
  confidenceOf,
  initialDraft,
  initialSelection,
  splitByStatus,
  toggled,
  unsureCount,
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

describe('confidence', () => {
  const result = {
    answers: { transport: 'bike', happiness: 2, story: 'Fix the roads' },
    confidence: {
      transport: 'high' as const,
      happiness: 'low' as const,
      story: 'medium' as const,
    },
  };

  it('is none for a question AI gave no level for', () => {
    expect(confidenceOf(result, 'where')).toBe('none');
    expect(confidenceOf(result, 'transport')).toBe('high');
  });

  it('counts the answers AI was unsure about', () => {
    expect(unsureCount(fields, result)).toBe(2);
  });
});

describe('contribution selection', () => {
  const result = {
    contributions: [
      { title: 'Shade', text: 'Add shade', author_label: 'Anna' },
      { title: 'Toilets', text: 'Open them', author_label: 'Mo' },
      { title: 'Water', text: 'A fountain', author_label: 'Jess' },
    ],
  };

  it('starts with every contribution chosen', () => {
    expect(initialSelection(result)).toEqual([0, 1, 2]);
  });

  it('toggles one contribution and keeps the order', () => {
    expect(toggled([0, 1, 2], 1)).toEqual([0, 2]);
    expect(toggled([2, 0], 1)).toEqual([0, 1, 2]);
  });
});

describe('approvalFor', () => {
  it('sends the checked answers of a message matched to the survey', () => {
    expect(
      approvalFor(item({}), fields, { transport: 'car', story: '' }, [])
    ).toEqual({ id: 'item-1', answers: { transport: 'car' } });
  });

  it('has nothing to send without answers', () => {
    expect(approvalFor(item({}), fields, {}, [])).toBeUndefined();
  });

  it('sends the chosen contributions of a group chat', () => {
    const groupChat = item({ kind: 'group_chat', matches_answers: false });

    expect(approvalFor(groupChat, fields, {}, [0, 2])).toEqual({
      id: 'item-1',
      contribution_indexes: [0, 2],
    });
    expect(approvalFor(groupChat, fields, {}, [])).toBeUndefined();
  });
});

describe('splitByStatus', () => {
  it('keeps pending and rejected items apart, and leaves out approved ones', () => {
    const pending = item({});
    const rejected = item({ status: 'rejected', reject_reason: 'spam' });
    const approved = item({ status: 'approved' });

    expect(splitByStatus([pending, rejected, approved])).toEqual({
      pending: [pending],
      rejected: [rejected],
    });
  });
});
