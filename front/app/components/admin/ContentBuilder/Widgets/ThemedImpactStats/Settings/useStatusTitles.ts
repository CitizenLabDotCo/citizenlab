import useIdeaStatuses from 'api/idea_statuses/useIdeaStatuses';

import { titlesByCode } from './labels';

const EXCLUDE_CODES = ['custom' as const, 'prescreening' as const];

// The title of each status a stat can count, from the platform's own statuses.
const useStatusTitles = (enabled = true) => {
  const { data: ideation } = useIdeaStatuses({
    enabled,
    queryParams: {
      participation_method: 'ideation',
      exclude_codes: EXCLUDE_CODES,
    },
  });
  const { data: proposals } = useIdeaStatuses({
    enabled,
    queryParams: {
      participation_method: 'proposals',
      exclude_codes: EXCLUDE_CODES,
    },
  });

  if (!ideation || !proposals) return undefined;

  const toEntries = (statuses: typeof ideation) =>
    statuses.data.map(({ attributes }) => ({
      code: attributes.code,
      title: attributes.title_multiloc,
    }));

  return titlesByCode(toEntries(ideation), toEntries(proposals));
};

export default useStatusTitles;
