import { QueryKeys } from 'utils/cl-react-query/types';

import { PreCheckParameters } from './types';

const baseKey = { type: 'phase_question_pre_check' };

const phaseQuestionPreCheckKeys = {
  all: () => [baseKey],
  items: () => [{ ...baseKey, operation: 'item' }],
  item: (parameters: PreCheckParameters) => [
    { ...baseKey, operation: 'item', parameters },
  ],
} satisfies QueryKeys;

export default phaseQuestionPreCheckKeys;
