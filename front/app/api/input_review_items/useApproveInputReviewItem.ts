import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import phaseInsightsKeys from 'api/phase_insights/keys';
import submissionsCountKeys from 'api/submission_count/keys';
import surveyResultsKeys from 'api/survey_results/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import { IInputReviewItem, InputReviewApproval } from './types';

const approveInputReviewItem = ({ id, ...approval }: InputReviewApproval) =>
  fetcher<IInputReviewItem>({
    path: `/input_review_items/${id}/approve`,
    action: 'post',
    body: approval,
  });

/** Approves a message, which turns it into inputs. */
const useApproveInputReviewItem = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputReviewItem, CLErrors, InputReviewApproval>({
    mutationFn: approveInputReviewItem,
    onSuccess: () => {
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

export default useApproveInputReviewItem;
