import { QueryKeys } from 'utils/cl-react-query/types';

import { IInputResponsesPdfEstimateParameters } from './types';

const baseKey = {
  type: 'input_responses_pdf_estimate',
};

const inputResponsesPdfEstimateKeys = {
  all: () => [baseKey],
  items: () => [{ ...baseKey, operation: 'item' }],
  item: (parameters: IInputResponsesPdfEstimateParameters) => [
    { ...baseKey, operation: 'item', parameters },
  ],
} satisfies QueryKeys;

export default inputResponsesPdfEstimateKeys;
