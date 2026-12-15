import { useQueries } from '@tanstack/react-query';
import { chunk } from 'lodash-es';

import phaseAutoTagsKeys from './keys';
import { IAutoTagging } from './types';
import { fetchPhaseAutoTags } from './usePhaseAutoTags';

// As many as a page of the Manage list: a page loaded later adds a request
// and leaves the earlier ones cached. It also keeps the URL short.
const IDS_PER_REQUEST = 50;

/** The auto taggings of many inputs, such as the loaded rows of a list. */
const usePhaseAutoTaggings = (
  { phaseId, ideaIds }: { phaseId: string; ideaIds: string[] },
  { enabled = true } = {}
): IAutoTagging[] =>
  useQueries({
    queries: chunk(ideaIds, IDS_PER_REQUEST).map((ids) => ({
      queryKey: phaseAutoTagsKeys.list({ phaseId, ideaIds: ids }),
      queryFn: () => fetchPhaseAutoTags({ phaseId, ideaIds: ids }),
      enabled,
    })),
    combine: (results) =>
      results.flatMap((result) => result.data?.meta.taggings ?? []),
  });

export default usePhaseAutoTaggings;
