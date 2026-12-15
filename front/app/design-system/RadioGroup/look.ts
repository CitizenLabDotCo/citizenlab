import { createContext } from 'react';

// How the radios of a group are drawn.
// Rows: a bordered list of choices, each a padded row with a description,
// the chosen one filled (Auto-tag's methods).
// Large: labels in Body 14/20, as in a form dialog.
export type RadioGroupLook = {
  variant: 'default' | 'rows';
  size: 'default' | 'large';
};

export const RadioGroupLookContext = createContext<RadioGroupLook>({
  variant: 'default',
  size: 'default',
});
