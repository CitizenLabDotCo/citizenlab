import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import { IInputReviewItem } from './types';

const rerunInputReviewItem = (id: string) =>
  fetcher<IInputReviewItem>({
    path: `/input_review_items/${id}/rerun`,
    action: 'post',
    body: {},
  });

/** Asks AI to read a message again. */
const useRerunInputReviewItem = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputReviewItem, CLErrors, string>({
    mutationFn: rerunInputReviewItem,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: inputReviewItemsKeys.lists(),
      }),
  });
};

export default useRerunInputReviewItem;
