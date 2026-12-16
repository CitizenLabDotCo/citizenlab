import {
  accentFill,
  accentOnDark,
  accentOnLight,
  contrastRatio,
  generateTones,
  mixInOklab,
  pickLabelColor,
  Tones,
} from './colorTones';

// The expected tones come from running the script of the "Branding colors" design on
// these colours, so a difference means the port no longer matches the design.
const DESIGN_TONES: Record<string, [string, string, string, string]> = {
  '#4008ce': ['#f1f3ff', '#d8ddfe', '#1e1c55', '#5457b1'],
  '#a24908': ['#fef0e9', '#fed6c2', '#411901', '#9e4501'],
  '#0a5159': ['#e9f6f8', '#c8e6eb', '#002d32', '#2f6e76'],
  '#008292': ['#e4f8fb', '#bce9f1', '#022c33', '#14707d'],
  '#0f4033': ['#ecf6f2', '#cee6dd', '#012e23', '#406e5f'],
  '#6b8f00': ['#eef8e0', '#d4e9b3', '#1f2c02', '#536e11'],
  '#1d4ed8': ['#eef4fe', '#d1e0ff', '#0c2156', '#3a5eb2'],
  '#2563eb': ['#eef4ff', '#d0e0ff', '#0a2256', '#365fb2'],
  '#c8102e': ['#ffefee', '#fdd5d2', '#4c060e', '#a43a3d'],
  '#14284b': ['#eef4fe', '#d3e1f8', '#112548', '#4c648b'],
  '#777777': ['#f3f3f3', '#dfdfdf', '#262626', '#636363'],
  '#000000': ['#f3f3f3', '#dfdfdf', '#000000', '#636363'],
  '#ffffff': ['#f3f3f3', '#dfdfdf', '#262626', '#636363'],
};

// Label colours from the same script: on the colour itself, and on its Deep tone.
const DESIGN_LABELS: Record<string, [string, string]> = {
  '#4008ce': ['#f1f3ff', '#f1f3ff'],
  '#0a5159': ['#eaf6f8', '#eaf6f8'],
  '#008292': ['#000000', '#e6f7fb'],
  '#6b8f00': ['#161e08', '#eef7e2'],
  '#14284b': ['#eef4fd', '#eef4fd'],
  '#777777': ['#060606', '#f3f3f3'],
  '#ffffff': ['#1b1b1b', '#f3f3f3'],
};

describe('generateTones', () => {
  it.each(Object.entries(DESIGN_TONES))(
    'matches the design for %s',
    (hex, [pale, soft, deep, mid]) => {
      expect(generateTones(hex)).toEqual({ pale, soft, exact: hex, deep, mid });
    }
  );

  it('gives the exact tone in lower case, like the generated ones', () => {
    expect(generateTones('#4008CE')?.exact).toBe('#4008ce');
    expect(generateTones('#4008CE')?.deep).toBe('#1e1c55');
  });

  it('reads a three-digit colour as its six-digit form', () => {
    expect(generateTones('#333')).toEqual(generateTones('#333333'));
  });

  it.each([null, '', '#abcd', 'red', '#4008ce00'])(
    'returns null for %p',
    (value) => {
      expect(generateTones(value)).toBeNull();
    }
  );
});

describe('pickLabelColor', () => {
  it.each(Object.entries(DESIGN_LABELS))(
    'matches the design for %s',
    (hex, [onExact, onDeep]) => {
      const deep = DESIGN_TONES[hex][2];
      expect(pickLabelColor(hex, hex)).toBe(onExact);
      expect(pickLabelColor(deep, hex)).toBe(onDeep);
    }
  );

  it('reaches 4.5:1 whenever a tint can', () => {
    ['#4008ce', '#c8102e', '#1d4ed8', '#0f4033'].forEach((hex) => {
      expect(
        contrastRatio(pickLabelColor(hex, hex), hex)
      ).toBeGreaterThanOrEqual(4.5);
    });
  });
});

// The design's default brands and test brands: Primary, Secondary, Text, and the accents
// its script picks for them.
const DESIGN_ACCENTS: [string, string, string, string, string, string][] = [
  ['#0f4033', '#dcf58b', '#0f4033', '#5b6c0c', '#dcf58b', '#dcf58b'],
  ['#12312f', '#f0562b', '#161a19', '#f0562b', '#fed5c9', '#f0562b'],
  ['#14284b', '#f2bf4f', '#14284b', '#7e5d08', '#f2bf4f', '#f2bf4f'],
  ['#4008ce', '#a24908', '#2f2f2f', '#a24908', '#fed6c2', '#fed6c2'],
  ['#0a5159', '#008292', '#333333', '#008292', '#bce9f1', '#008292'],
  ['#c8102e', '#14284b', '#2b2b2b', '#14284b', '#d3e1f8', '#d3e1f8'],
];

const tonesOf = (hex: string): Tones => {
  const tones = generateTones(hex);
  if (!tones) throw new Error(`No tones for ${hex}`);
  return tones;
};

describe('accentOnLight, accentFill and accentOnDark', () => {
  it.each(DESIGN_ACCENTS)(
    'match the design for %s and %s',
    (primary, secondary, text, onLight, fill, onDark) => {
      expect(accentOnLight(tonesOf(primary), tonesOf(secondary))).toBe(onLight);
      expect(accentFill(tonesOf(primary), tonesOf(secondary), text)).toBe(fill);
      expect(accentOnDark(tonesOf(primary), tonesOf(secondary))).toBe(onDark);
    }
  );
});

// The label colour on the Deep tone is the design's --p-on-deep, the text of a dark panel.
const DESIGN_ON_DEEP: [string, string][] = [
  ['#0f4033', '#ecf6f2'],
  ['#12312f', '#eef5f4'],
  ['#14284b', '#eef4fd'],
  ['#4008ce', '#f1f3ff'],
  ['#0a5159', '#eaf6f8'],
  ['#c8102e', '#ffefee'],
];

describe('pickLabelColor on the Deep tone', () => {
  it.each(DESIGN_ON_DEEP)('matches the design for %s', (primary, onDeep) => {
    const tones = tonesOf(primary);
    expect(pickLabelColor(tones.deep, tones.exact)).toBe(onDeep);
  });
});

describe('contrastRatio', () => {
  it('is the same both ways round', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
  });

  it('is 1 for the same colour', () => {
    expect(contrastRatio('#4008ce', '#4008ce')).toBe(1);
  });
});

describe('mixInOklab', () => {
  it('gives either colour at the ends', () => {
    expect(mixInOklab('#333333', 100, '#f7f6f3')).toBe('#333333');
    expect(mixInOklab('#333333', 0, '#f7f6f3')).toBe('#f7f6f3');
  });

  // What Chrome draws for the same color-mix().
  it('matches the browser', () => {
    expect(mixInOklab('#333', 70, '#f7f6f3')).toBe('#686867');
    expect(mixInOklab('#333333', 52, '#f7f6f3')).toBe('#8b8a89');
    expect(mixInOklab('#0a3d62', 40, '#ffffff')).toBe('#9aadbf');
  });

  it('is null for a colour that is not hex', () => {
    expect(mixInOklab('transparent', 50, '#ffffff')).toBeNull();
  });
});
