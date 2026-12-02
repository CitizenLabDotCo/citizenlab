import { createContext, useContext } from 'react';

import { BuilderField } from './state';

// The builder's fields, for components that need to see the whole form (the
// settings panel's logic tab, the toolbox). Rows get their field as a prop
// instead, so typing in one field doesn't re-render all of them.
const BuilderFieldsContext = createContext<BuilderField[] | null>(null);

export const BuilderFieldsProvider = BuilderFieldsContext.Provider;

export const useBuilderFields = (): BuilderField[] => {
  const fields = useContext(BuilderFieldsContext);
  if (!fields) {
    throw new Error('useBuilderFields must be used inside the form builder');
  }
  return fields;
};
