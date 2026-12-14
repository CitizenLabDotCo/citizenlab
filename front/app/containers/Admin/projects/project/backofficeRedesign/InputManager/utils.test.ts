import { IAutoTagData } from 'api/phase_auto_tags/types';

import { hasAutoTaggedInputs } from './utils';

const tag = (id: string, totalCount: number): IAutoTagData => ({
  id,
  type: 'auto_tag',
  attributes: { name: id, tag_type: 'nlp_topic', total_count: totalCount },
});

describe('hasAutoTaggedInputs', () => {
  it('is true when inputs of the phase have one of its auto tags', () => {
    expect(hasAutoTaggedInputs([tag('parks', 1)], { parks: 2 })).toBe(true);
  });

  it('leaves out tags only on inputs of other phases', () => {
    // The analysis covers the whole project; this phase has none of them.
    expect(hasAutoTaggedInputs([tag('parks', 5)], {})).toBe(false);
    expect(hasAutoTaggedInputs([tag('parks', 5)], undefined)).toBe(false);
  });

  it("leaves out other analyses' tags in the counts", () => {
    expect(hasAutoTaggedInputs([tag('parks', 1)], { question: 4 })).toBe(false);
  });
});
