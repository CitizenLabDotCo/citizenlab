import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import { IInputReviewItem, IInputReviewItemAdd } from './types';

const addInputReviewItem = ({ phaseId, ...item }: IInputReviewItemAdd) =>
  fetcher<IInputReviewItem>({
    path: `/phases/${phaseId}/input_review_items`,
    action: 'post',
    body: { input_review_item: item },
  });

/** A manager adding a message received on another channel to the queue. */
const useAddInputReviewItem = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputReviewItem, CLErrors, IInputReviewItemAdd>({
    mutationFn: addInputReviewItem,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: inputReviewItemsKeys.lists(),
      }),
  });
};

export default useAddInputReviewItem;
