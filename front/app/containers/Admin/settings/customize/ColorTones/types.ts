import { Tones } from 'utils/colorTones';

export type Palette = {
  primary: Tones;
  secondary: Tones;
  text: string;
  // Generated, so they reach 4.5:1 where any tint of the Primary hue can.
  primaryLabel: string;
  deepLabel: string;
};
