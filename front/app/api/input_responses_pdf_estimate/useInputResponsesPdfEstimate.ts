import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import useDebouncedValue from 'hooks/useDebouncedValue';

import fetcher from 'utils/cl-react-query/fetcher';
import { NO_PLACEHOLDER_DATA } from 'utils/cl-react-query/queryClient';

import inputResponsesPdfEstimateKeys from './keys';
import {
  IInputResponsesPdfEstimate,
  IInputResponsesPdfEstimateParameters,
  InputResponsesPdfEstimateKeys,
} from './types';

// Each estimate renders a sample of the PDF on the server, so wait until the
// admin stops toggling fields before asking.
const DEBOUNCE_MS = 600;

const fetchEstimate = ({
  phaseId,
  redactedFieldKeys,
  hideUnanswered,
}: IInputResponsesPdfEstimateParameters) =>
  fetcher<IInputResponsesPdfEstimate>({
    path: `/phases/${phaseId}/input_responses_pdf_estimate`,
    action: 'get',
    queryParams: {
      redacted_field_keys: redactedFieldKeys,
      hide_unanswered: hideUnanswered,
    },
  });

const useInputResponsesPdfEstimate = (
  {
    phaseId,
    redactedFieldKeys,
    hideUnanswered,
  }: IInputResponsesPdfEstimateParameters,
  { enabled }: { enabled: boolean }
) => {
  // A string, so that a new array with the same keys does not restart the
  // debounce on every render.
  const keys = [...redactedFieldKeys].sort().join(',');
  const debouncedKeys = useDebouncedValue(keys, DEBOUNCE_MS);
  const debouncedHideUnanswered = useDebouncedValue(
    hideUnanswered,
    DEBOUNCE_MS
  );
  // Only ask once the debounced values caught up. Otherwise the first request
  // goes out with the values from before the fields loaded (no field
  // redacted), and its estimate is wrong.
  const settled =
    debouncedKeys === keys && debouncedHideUnanswered === hideUnanswered;
  const parameters = {
    phaseId,
    redactedFieldKeys: debouncedKeys ? debouncedKeys.split(',') : [],
    hideUnanswered: debouncedHideUnanswered,
  };

  const query = useQuery<
    IInputResponsesPdfEstimate,
    CLErrors,
    IInputResponsesPdfEstimate,
    InputResponsesPdfEstimateKeys
  >({
    queryKey: inputResponsesPdfEstimateKeys.item(parameters),
    queryFn: () => fetchEstimate(parameters),
    enabled: enabled && settled,
    // New responses can come in at any time: estimate again when the export
    // modal is reopened instead of keeping the first answer forever.
    staleTime: 0,
    // But not each time the tab regains focus: every estimate renders a
    // sample of the PDF on the server.
    refetchOnWindowFocus: false,
    // An estimate for other settings is wrong (page count, ZIP notice): show
    // nothing rather than the previous answer while the new one loads.
    placeholderData: NO_PLACEHOLDER_DATA,
  });

  return {
    ...query,
    // Also while the debounce waits, so the estimate area does not go blank
    // between a settings change and the request.
    isEstimating: enabled && (!settled || query.isLoading),
  };
};

export default useInputResponsesPdfEstimate;
