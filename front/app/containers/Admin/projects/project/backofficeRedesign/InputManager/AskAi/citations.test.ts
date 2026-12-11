import { citedIds, parseAnswer, plainAnswer } from './citations';

const a = '0b5e6a52-1c2d-4e3f-8a9b-0c1d2e3f4a5b';
const b = '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a';

describe('parseAnswer', () => {
  it('splits an answer into text and citations', () => {
    expect(parseAnswer(`Benches [${a}]. Trees [${b}].`)).toEqual([
      { kind: 'text', text: 'Benches ' },
      { kind: 'citation', ids: [a] },
      { kind: 'text', text: '. Trees ' },
      { kind: 'citation', ids: [b] },
      { kind: 'text', text: '.' },
    ]);
  });

  it('joins citations that follow each other', () => {
    expect(parseAnswer(`Benches [${a}] [${b}]`)).toEqual([
      { kind: 'text', text: 'Benches ' },
      { kind: 'citation', ids: [a, b] },
    ]);
    expect(parseAnswer(`Benches [${a}, ${b}, ${a}]`)).toEqual([
      { kind: 'text', text: 'Benches ' },
      { kind: 'citation', ids: [a, b] },
    ]);
  });

  it('reads ids without brackets, as older answers may have them', () => {
    expect(parseAnswer(`Benches ${a}`)).toEqual([
      { kind: 'text', text: 'Benches ' },
      { kind: 'citation', ids: [a] },
    ]);
  });

  it('leaves an answer without citations as text', () => {
    expect(parseAnswer('No input mentions benches.')).toEqual([
      { kind: 'text', text: 'No input mentions benches.' },
    ]);
  });

  it('ignores what only looks like an id', () => {
    expect(parseAnswer('Code [1234-5678]')).toEqual([
      { kind: 'text', text: 'Code [1234-5678]' },
    ]);
  });
});

describe('citedIds', () => {
  it('lists each cited input once, in the order first cited', () => {
    expect(citedIds(`Trees [${b}]. Benches [${a}] [${b}].`)).toEqual([b, a]);
  });

  it('is empty without citations', () => {
    expect(citedIds('Nothing to cite.')).toEqual([]);
  });
});

describe('plainAnswer', () => {
  it('drops the citations and the spaces before them', () => {
    expect(plainAnswer(`Benches [${a}] [${b}], and trees [${b}].`)).toBe(
      'Benches, and trees.'
    );
  });
});
