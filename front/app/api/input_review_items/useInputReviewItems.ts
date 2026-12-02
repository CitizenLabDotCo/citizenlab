import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import inputReviewItemsKeys from './keys';
import { IInputReviewItems, InputReviewItemsKeys } from './types';

const POLL_INTERVAL = 2000;

const fetchInputReviewItems = (phaseId: string) =>
  fetcher<IInputReviewItems>({
    path: `/phases/${phaseId}/input_review_items`,
    action: 'get',
  });

const isReading = (items: IInputReviewItems | undefined) =>
  !!items?.data.some(
    (item) =>
      item.attributes.status === 'pending' &&
      ['pending', 'in_progress'].includes(item.attributes.ai_status)
  );

/** The phase's review queue, polled while AI is still reading a message. */
const useInputReviewItems = ({
  phaseId,
  enabled = true,
}: {
  phaseId: string;
  enabled?: boolean;
}) =>
  useQuery<
    IInputReviewItems,
    CLErrors,
    IInputReviewItems,
    InputReviewItemsKeys
  >({
    queryKey: inputReviewItemsKeys.list({ phaseId }),
    queryFn: () => fetchInputReviewItems(phaseId),
    enabled,
    refetchInterval: ({ state }) =>
      isReading(state.data) ? POLL_INTERVAL : false,
  });

export default useInputReviewItems;
