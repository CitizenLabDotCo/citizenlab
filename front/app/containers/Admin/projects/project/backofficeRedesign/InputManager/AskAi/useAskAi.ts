import { useReducer } from 'react';

import { askAiReducer, initialAskAiState } from './askAiState';
import usePanelWidth from './usePanelWidth';

// The Ask AI panel of a Manage view: what it shows, and how wide it is.
const useAskAi = () => {
  const [state, dispatch] = useReducer(askAiReducer, initialAskAiState);
  const [width, setWidth] = usePanelWidth();

  return { state, dispatch, width, setWidth };
};

export type AskAi = ReturnType<typeof useAskAi>;

export default useAskAi;
