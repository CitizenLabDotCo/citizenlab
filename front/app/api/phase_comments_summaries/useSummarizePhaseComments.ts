import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseCommentsSummariesKeys from './keys';
import { IPhaseCommentsSummary, IPhaseCommentsSummaryParams } from './types';

const summarizePhaseComments = ({
  phaseId,
  inputId,
}: IPhaseCommentsSummaryParams) =>
  fetcher<IPhaseCommentsSummary>({
    path: `/phases/${phaseId}/inputs/${inputId}/comments_summary`,
    action: 'post',
    body: null,
  });

/** Asks AI to summarize an input's comments, again if it did before. */
const useSummarizePhaseComments = () => {
  const queryClient = useQueryClient();
  return useMutation<
    IPhaseCommentsSummary,
    CLErrors,
    IPhaseCommentsSummaryParams
  >({
    mutationFn: summarizePhaseComments,
    onSuccess: (summary, params) =>
      queryClient.setQueryData(
        phaseCommentsSummariesKeys.item(params),
        summary
      ),
  });
};

export default useSummarizePhaseComments;
