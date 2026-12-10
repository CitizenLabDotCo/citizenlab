import { Keys } from 'utils/cl-react-query/types';

import inputResponsesPdfEstimateKeys from './keys';

export type InputResponsesPdfEstimateKeys = Keys<
  typeof inputResponsesPdfEstimateKeys
>;

export interface IInputResponsesPdfEstimateParameters {
  phaseId: string;
  redactedFieldKeys: string[];
  hideUnanswered: boolean;
}

export interface IInputResponsesPdfEstimate {
  data: {
    type: 'input_responses_pdf_estimate';
    attributes: {
      responses: number;
      pages: number;
      // Too big for one PDF: the export will be a ZIP of PDF parts.
      split: boolean;
    };
  };
}
