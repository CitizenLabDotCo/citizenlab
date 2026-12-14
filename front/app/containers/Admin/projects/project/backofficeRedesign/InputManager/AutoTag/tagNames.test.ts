import { mockInputTopic } from 'api/input_topics/__mocks__/data';
import { IInputTopicData } from 'api/input_topics/types';

import { isTagNameTaken } from './tagNames';

const topic = (id: string, title: string, depth = 0): IInputTopicData => ({
  ...mockInputTopic,
  id,
  attributes: {
    ...mockInputTopic.attributes,
    title_multiloc: { en: title },
    depth,
  },
});

describe('isTagNameTaken', () => {
  const topics = [topic('culture', 'Culture'), topic('child', 'Parks', 1)];

  it('finds a top-level tag with the name, ignoring case and spaces', () => {
    expect(isTagNameTaken(' culture ', topics)).toBe(true);
  });

  it('leaves out the tag being renamed and subtags', () => {
    expect(isTagNameTaken('Culture', topics, 'culture')).toBe(false);
    expect(isTagNameTaken('Parks', topics)).toBe(false);
  });
});
