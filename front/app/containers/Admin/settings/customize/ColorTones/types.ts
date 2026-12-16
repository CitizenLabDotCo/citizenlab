import { MessageDescriptor } from 'react-intl';

import { Tones } from 'utils/colorTones';

// WCAG AA for normal text, and for large text (24px, or 18.66px bold, and up).
export const MIN_CONTRAST = 4.5;
export const MIN_LARGE_TEXT_CONTRAST = 3;

export type Palette = {
  primary: Tones;
  secondary: Tones;
  text: string;
  // Generated, so they reach 4.5:1 where any tint of the Primary hue can.
  primaryLabel: string;
  deepLabel: string;
};

export type Check = {
  name: MessageDescriptor;
  ratio: number;
  // MIN_CONTRAST unless the pair is only used for large text.
  minimum?: number;
  // The colour field an admin changes to fix the check.
  fieldId: string;
  fixLabel: MessageDescriptor;
};
