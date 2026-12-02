import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import { IInputReviewItem, InputReviewRejection } from './types';

const rejectInputReviewItem = ({ id, ...rejection }: InputReviewRejection) =>
  fetcher<IInputReviewItem>({
    path: `/input_review_items/${id}/reject`,
    action: 'post',
    body: rejection,
  });

/** Rejects a message, which wipes its text. */
const useRejectInputReviewItem = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputReviewItem, CLErrors, InputReviewRejection>({
    mutationFn: rejectInputReviewItem,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: inputReviewItemsKeys.lists(),
      }),
  });
};

export default useRejectInputReviewItem;
