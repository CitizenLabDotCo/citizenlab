import { MessageDescriptor } from 'react-intl';

// WCAG AA for normal text, and for large text (24px, or 18.66px bold, and up).
export const MIN_CONTRAST = 4.5;
export const MIN_LARGE_TEXT_CONTRAST = 3;

export type Check = {
  name: MessageDescriptor;
  ratio: number;
  // MIN_CONTRAST unless the pair is only used for large text.
  minimum?: number;
  // The colour field an admin changes to fix the check.
  fieldId: string;
  fixLabel: MessageDescriptor;
};
