import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import { IInputReviewItem } from './types';

const rejectInputReviewItem = (id: string) =>
  fetcher<IInputReviewItem>({
    path: `/input_review_items/${id}/reject`,
    action: 'post',
    body: {},
  });

/** Discards a whole message, which wipes its text. */
const useRejectInputReviewItem = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputReviewItem, CLErrors, string>({
    mutationFn: rejectInputReviewItem,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: inputReviewItemsKeys.lists(),
      }),
  });
};

export default useRejectInputReviewItem;
