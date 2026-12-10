import { createContext } from 'react';

import { Multiloc } from 'typings';

// Given by a modal that shows the error message as a step in its own place,
// so only one modal is open at a time. It gets the message to start from and
// hands back the edited one when the step is done.
type ShowErrorMessageStep = (
  valueMultiloc: Multiloc,
  onDone: (valueMultiloc: Multiloc) => void
) => void;

const ErrorMessageStepContext = createContext<ShowErrorMessageStep | null>(
  null
);

export default ErrorMessageStepContext;
