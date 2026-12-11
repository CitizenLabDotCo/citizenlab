import {
  calculateContrastRatio,
  hexToRgb,
} from '@citizenlab/cl2-component-library';

// Tones of a brand colour for the themed widgets, as in the "Branding colors"
// design. They are worked out from the colour every time, never stored.

export type Tones = {
  pale: string;
  soft: string;
  exact: string;
  deep: string;
  // Not shown in Branding: only an accent falls back to it (see accentOnLight).
  mid: string;
};

type Lch = { L: number; C: number; h: number };

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const SHORT_HEX_COLOR = /^#[0-9a-f]{3}$/i;

// Platforms can store a colour as #rgb, which the rest of this file does not read.
const toLongHex = (hex: string) =>
  SHORT_HEX_COLOR.test(hex)
    ? `#${[...hex.slice(1)].map((digit) => digit + digit).join('')}`
    : hex;

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);

const toGamma = (value: number) =>
  value <= 0.0031308 ? 12.92 * value : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;

const hexToChannels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);

const channelsToHex = (channels: number[]) =>
  `#${channels
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, channel)) * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

// sRGB to OKLab and back, with the matrices from https://bottosson.github.io/posts/oklab/
const toOklab = (hex: string) => {
  const [r, g, b] = hexToChannels(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const fromOklab = (L: number, a: number, b: number) => {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

const toLch = (hex: string): Lch => {
  const [L, a, b] = toOklab(hex);
  return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) };
};

const inGamut = (linear: number[]) =>
  linear.every((channel) => channel >= -0.0005 && channel <= 1.0005);

// A colour the screen cannot show keeps its lightness and hue and loses chroma, a step
// at a time (the design's rule), until it fits; at worst it becomes grey.
const fromLch = (L: number, C: number, h: number) => {
  let chroma = C;
  for (let step = 0; step < 28; step++) {
    const linear = fromOklab(L, chroma * Math.cos(h), chroma * Math.sin(h));
    if (inGamut(linear)) return channelsToHex(linear.map(toGamma));
    chroma *= 0.92;
  }
  return channelsToHex(fromOklab(L, 0, 0).map(toGamma));
};

export const generateTones = (color: string | null): Tones | null => {
  const hex = color && toLongHex(color);
  if (!hex || !HEX_COLOR.test(hex)) return null;

  const { L, C, h } = toLch(hex);

  return {
    pale: fromLch(0.965, Math.min(C * 0.22, 0.035), h),
    soft: fromLch(0.905, Math.min(C * 0.5, 0.075), h),
    exact: hex.toLowerCase(),
    deep: fromLch(Math.min(L, 0.27), Math.min(C, 0.1), h),
    mid: fromLch(0.5, Math.min(C, 0.14), h),
  };
};

export const contrastRatio = (first: string, second: string) => {
  const a = hexToRgb(first);
  const b = hexToRgb(second);
  if (!a || !b) return 1;

  const ratio = calculateContrastRatio([a.r, a.g, a.b], [b.r, b.g, b.b]);
  // calculateContrastRatio divides the first by the second, so it is below 1
  // when the second colour is the lighter one.
  return ratio < 1 ? 1 / ratio : ratio;
};

const MIN_TEXT_CONTRAST = 4.5;

// A text colour for a background, in the hue of the brand colour. It tries very light
// and very dark tints, starting on the side that contrasts more, and takes the least
// extreme one that reaches 4.5:1. If no tint does, black or white.
export const pickLabelColor = (background: string, hueSource: string) => {
  const { C, h } = toLch(hueSource);
  const lightChroma = Math.min(C * 0.2, 0.03);
  const darkChroma = Math.min(C * 0.3, 0.04);

  // The loops step as the design's do, so the candidates are the same colours.
  const light: string[] = [];
  for (let L = 0.965; L <= 0.995; L += 0.005) {
    light.push(fromLch(L, lightChroma, h));
  }
  const dark: string[] = [];
  for (let L = 0.22; L >= 0.1; L -= 0.02) {
    dark.push(fromLch(L, darkChroma, h));
  }

  const passes = (color: string) =>
    contrastRatio(color, background) >= MIN_TEXT_CONTRAST;
  const preferLight =
    contrastRatio(light[0], background) >= contrastRatio(dark[0], background);
  const [first, second] = preferLight ? [light, dark] : [dark, light];
  const label = first.find(passes) ?? second.find(passes);
  if (label) return label;

  return contrastRatio('#ffffff', background) >
    contrastRatio('#000000', background)
    ? '#ffffff'
    : '#000000';
};

// Outside the Accent combination, Secondary is only an accent on the themed widgets (the
// design's colour rule). These decide which tone of it a widget may use, as the design does.

// A small mark on a light panel (a dot, a bar): Secondary if it shows on the Pale tone, else
// its mid tone, which always does.
export const accentOnLight = (primary: Tones, secondary: Tones) =>
  contrastRatio(secondary.exact, primary.pale) >= 3
    ? secondary.exact
    : secondary.mid;

// A small mark on a dark panel (Primary Deep): Secondary if it shows on Deep, else its Soft
// tone, which always does.
export const accentOnDark = (primary: Tones, secondary: Tones) =>
  contrastRatio(secondary.exact, primary.deep) >= 3
    ? secondary.exact
    : secondary.soft;

// A fill that text sits on (the highlight behind a heading's last words): Secondary if
// the text and the Deep tone both read on it, else its Soft tone.
export const accentFill = (primary: Tones, secondary: Tones, text: string) =>
  contrastRatio(text, secondary.exact) >= MIN_TEXT_CONTRAST &&
  contrastRatio(primary.deep, secondary.exact) >= MIN_TEXT_CONTRAST
    ? secondary.exact
    : secondary.soft;

// The colour CSS draws for `color-mix(in oklab, color share%, background)`, as hex, so the
// widgets can draw it in any browser and the Branding page can check its contrast. Null for
// a colour that is not hex.
export const mixInOklab = (
  color: string,
  share: number,
  background: string
) => {
  const first = toLongHex(color);
  const second = toLongHex(background);
  if (!HEX_COLOR.test(first) || !HEX_COLOR.test(second)) return null;

  const weight = share / 100;
  const ours = toOklab(first);
  const theirs = toOklab(second);
  const [L, a, b] = ours.map(
    (value, index) => value * weight + theirs[index] * (1 - weight)
  );
  return channelsToHex(fromOklab(L, a, b).map(toGamma));
};
