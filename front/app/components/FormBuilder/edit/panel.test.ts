import {
  PanelState,
  closeIfSelected,
  closePanel,
  closedPanel,
  selectField,
} from './panel';

const openOn = (uid: string, visited: string[] = []): PanelState => ({
  selection: { uid, tab: 'content' },
  visitedUids: new Set(visited),
});

describe('selectField', () => {
  it('opens a field when nothing is open', () => {
    expect(selectField(closedPanel, 'a', 'content')).toEqual(openOn('a'));
  });

  it('marks the field it leaves as visited', () => {
    expect(selectField(openOn('a'), 'b', 'logic')).toEqual({
      selection: { uid: 'b', tab: 'logic' },
      visitedUids: new Set(['a']),
    });
  });

  it('does not mark a field as visited when only the tab changes', () => {
    expect(selectField(openOn('a'), 'a', 'logic')).toEqual({
      selection: { uid: 'a', tab: 'logic' },
      visitedUids: new Set(),
    });
  });

  it('does not change the panel it was given', () => {
    const panel = openOn('a');
    selectField(panel, 'b', 'content');

    expect(panel).toEqual(openOn('a'));
  });
});

describe('closePanel', () => {
  it('closes the panel and marks the open field as visited', () => {
    expect(closePanel(openOn('a', ['x']))).toEqual({
      selection: undefined,
      visitedUids: new Set(['x', 'a']),
    });
  });

  it('leaves a closed panel as it is', () => {
    expect(closePanel(closedPanel)).toEqual(closedPanel);
  });
});

describe('closeIfSelected', () => {
  it('closes the settings of that field without marking it as visited', () => {
    expect(closeIfSelected(openOn('a'), 'a')).toEqual(closedPanel);
  });

  it('keeps the settings of another field open', () => {
    const panel = openOn('a');

    expect(closeIfSelected(panel, 'b')).toBe(panel);
  });
});
