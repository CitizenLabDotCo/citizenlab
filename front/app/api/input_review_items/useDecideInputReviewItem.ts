import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import phaseInsightsKeys from 'api/phase_insights/keys';
import submissionsCountKeys from 'api/submission_count/keys';
import surveyResultsKeys from 'api/survey_results/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import {
  IInputReviewItem,
  IInputReviewItems,
  InputReviewDecisions,
} from './types';

const decideInputReviewItem = ({ id, decisions }: InputReviewDecisions) =>
  fetcher<IInputReviewItem>({
    path: `/input_review_items/${id}/decide`,
    action: 'post',
    body: { decisions },
  });

/**
 * Adds or discards proposals AI made from a message. Added ones become inputs
 * at once.
 */
const useDecideInputReviewItem = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputReviewItem, CLErrors, InputReviewDecisions>({
    mutationFn: decideInputReviewItem,
    onSuccess: ({ data: item }) => {
      // The decision shows at once, before the queue is fetched again.
      queryClient.setQueriesData<IInputReviewItems>(
        { queryKey: inputReviewItemsKeys.lists() },
        (items) =>
          items && {
            ...items,
            data: items.data.map((current) =>
              current.id === item.id ? item : current
            ),
          }
      );
      queryClient.invalidateQueries({
        queryKey: inputReviewItemsKeys.lists(),
      });
      queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
      queryClient.invalidateQueries({ queryKey: submissionsCountKeys.items() });
      queryClient.invalidateQueries({ queryKey: surveyResultsKeys.all() });
      queryClient.invalidateQueries({ queryKey: phaseInsightsKeys.all() });
    },
  });
};

export default useDecideInputReviewItem;
