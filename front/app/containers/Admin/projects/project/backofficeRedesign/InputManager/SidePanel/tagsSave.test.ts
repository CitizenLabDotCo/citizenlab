import { IIdeaData } from 'api/ideas/types';

import { tagsSave } from './tagsSave';

const input = (supportsPublicVisibility: boolean) =>
  ({
    attributes: {
      supports_public_visibility: supportsPublicVisibility,
    },
  } as IIdeaData); // Only the attributes the save depends on.

describe('tagsSave', () => {
  it('saves the tags of an idea as an idea update', () => {
    expect(tagsSave(input(true), ['a', 'b'], ['b', 'c'])).toEqual({
      kind: 'idea',
      topicIds: ['b', 'c'],
    });
  });

  it('adds and removes the changed tags of a survey response', () => {
    expect(tagsSave(input(false), ['a', 'b'], ['b', 'c'])).toEqual({
      kind: 'response',
      addTagIds: ['c'],
      removeTagIds: ['a'],
    });
  });
});
