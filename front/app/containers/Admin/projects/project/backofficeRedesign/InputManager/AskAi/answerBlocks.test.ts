import { answerBlocks, inlineParts } from './answerBlocks';

describe('answerBlocks', () => {
  it('keeps paragraphs apart', () => {
    expect(answerBlocks('Benches come up.\n\nTrees too.')).toEqual([
      { kind: 'paragraph', text: 'Benches come up.' },
      { kind: 'paragraph', text: 'Trees too.' },
    ]);
  });

  it('reads a bullet list', () => {
    expect(
      answerBlocks('Three themes:\n- Station Street: speed\n* Parks\n• Trees')
    ).toEqual([
      { kind: 'paragraph', text: 'Three themes:' },
      {
        kind: 'list',
        ordered: false,
        items: ['Station Street: speed', 'Parks', 'Trees'],
      },
    ]);
  });

  it('reads a numbered list from its first number', () => {
    expect(answerBlocks('3. Benches\n4) Trees')).toEqual([
      { kind: 'list', ordered: true, start: 3, items: ['Benches', 'Trees'] },
    ]);
  });

  it('keeps one list across blank lines between its items', () => {
    expect(answerBlocks('- Benches\n\n- Trees')).toEqual([
      { kind: 'list', ordered: false, items: ['Benches', 'Trees'] },
    ]);
  });

  it('ends a list at the text after it', () => {
    expect(answerBlocks('- Benches\nIn short, seats.')).toEqual([
      { kind: 'list', ordered: false, items: ['Benches'] },
      { kind: 'paragraph', text: 'In short, seats.' },
    ]);
  });

  it('starts a new list after a line of text between items', () => {
    expect(answerBlocks('- Benches\nIn short, seats.\n- Trees')).toEqual([
      { kind: 'list', ordered: false, items: ['Benches'] },
      { kind: 'paragraph', text: 'In short, seats.' },
      { kind: 'list', ordered: false, items: ['Trees'] },
    ]);
  });

  it('adds an indented line to the item above it', () => {
    expect(answerBlocks('- Benches\n  by the river')).toEqual([
      { kind: 'list', ordered: false, items: ['Benches by the river'] },
    ]);
  });

  it('starts a new list when bullets follow numbers', () => {
    expect(answerBlocks('1. Benches\n- Trees')).toEqual([
      { kind: 'list', ordered: true, start: 1, items: ['Benches'] },
      { kind: 'list', ordered: false, items: ['Trees'] },
    ]);
  });

  it('reads headings', () => {
    expect(answerBlocks('## Safety\nSpeed comes up.')).toEqual([
      { kind: 'heading', text: 'Safety' },
      { kind: 'paragraph', text: 'Speed comes up.' },
    ]);
  });

  it('keeps the lines of a paragraph together', () => {
    expect(answerBlocks('Benches\nand trees')).toEqual([
      { kind: 'paragraph', text: 'Benches\nand trees' },
    ]);
  });
});

describe('inlineParts', () => {
  it('splits strong text from plain text', () => {
    expect(inlineParts('Most want **benches** and trees')).toEqual([
      { text: 'Most want ', isStrong: false },
      { text: 'benches', isStrong: true },
      { text: ' and trees', isStrong: false },
    ]);
  });

  it('keeps text without stars as it is', () => {
    expect(inlineParts('3 * 4')).toEqual([{ text: '3 * 4', isStrong: false }]);
  });
});
