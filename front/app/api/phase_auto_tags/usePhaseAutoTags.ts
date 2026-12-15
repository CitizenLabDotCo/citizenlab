import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseAutoTagsKeys from './keys';
import {
  IPhaseAutoTags,
  IPhaseAutoTagsParams,
  PhaseAutoTagsKeys,
} from './types';

export const fetchPhaseAutoTags = ({
  phaseId,
  ideaIds,
}: IPhaseAutoTagsParams) =>
  fetcher<IPhaseAutoTags>({
    path: `/phases/${phaseId}/auto_tags`,
    action: 'get',
    queryParams: { idea_ids: ideaIds },
  });

/** The tags of the phase's main analysis, and the taggings of `ideaIds`. */
const usePhaseAutoTags = (
  params: IPhaseAutoTagsParams,
  { enabled = true } = {}
) =>
  useQuery<IPhaseAutoTags, CLErrors, IPhaseAutoTags, PhaseAutoTagsKeys>({
    queryKey: phaseAutoTagsKeys.list(params),
    queryFn: () => fetchPhaseAutoTags(params),
    enabled,
  });

export default usePhaseAutoTags;
