import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseCommentsSummariesKeys from './keys';
import {
  IPhaseCommentsSummary,
  IPhaseCommentsSummaryParams,
  isSummarizing,
  PhaseCommentsSummariesKeys,
} from './types';

// How often to look again while the summary is written.
const POLL_INTERVAL = 2000;

const fetchPhaseCommentsSummary = ({
  phaseId,
  inputId,
}: IPhaseCommentsSummaryParams) =>
  fetcher<IPhaseCommentsSummary>({
    path: `/phases/${phaseId}/inputs/${inputId}/comments_summary`,
    action: 'get',
  });

/** The latest AI summary of an input's comments; an error when there is none. */
const usePhaseCommentsSummary = (params: IPhaseCommentsSummaryParams) =>
  useQuery<
    IPhaseCommentsSummary,
    CLErrors,
    IPhaseCommentsSummary,
    PhaseCommentsSummariesKeys
  >({
    queryKey: phaseCommentsSummariesKeys.item(params),
    queryFn: () => fetchPhaseCommentsSummary(params),
    retry: false,
    refetchInterval: (query) =>
      isSummarizing(query.state.data) ? POLL_INTERVAL : false,
  });

export default usePhaseCommentsSummary;
