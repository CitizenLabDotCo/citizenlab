import { IPhaseData } from 'api/phases/types';

import { getColumns } from './columns';

const phaseWith = (votingMethod?: string) =>
  ({
    attributes: { voting_method: votingMethod },
  } as unknown as IPhaseData);

const ideation = phaseWith();

describe('getColumns', () => {
  it('shows the tags of an ideation phase by default', () => {
    const { initial } = getColumns(ideation, {
      isProposals: false,
      hasTags: true,
      hasAutoTags: false,
    });

    expect(initial).toEqual(['status', 'channel', 'tags']);
  });

  it('leaves the tags out while the project has none', () => {
    const { initial } = getColumns(ideation, {
      isProposals: false,
      hasTags: false,
      hasAutoTags: false,
    });

    expect(initial).toEqual(['status', 'channel']);
  });

  it('adds the auto tags after the tags once the AI tagged inputs', () => {
    const { initial, available } = getColumns(ideation, {
      isProposals: false,
      hasTags: true,
      hasAutoTags: true,
    });

    expect(initial).toEqual(['status', 'channel', 'tags', 'autoTags']);
    expect(available.indexOf('tags')).toBe(available.indexOf('autoTags') - 1);
  });

  it('keeps the vote columns of a voting phase, with the auto tags', () => {
    const { initial } = getColumns(phaseWith('single_voting'), {
      isProposals: false,
      hasTags: true,
      hasAutoTags: true,
    });

    expect(initial).toEqual([
      'autoTags',
      'totalVotes',
      'votes',
      'offlineVotes',
      'comments',
    ]);
  });
});
