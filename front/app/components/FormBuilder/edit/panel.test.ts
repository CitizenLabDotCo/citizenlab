import {
  PanelState,
  closeIfSelected,
  closePanel,
  closedPanel,
  followNewId,
  selectField,
} from './panel';

const openOn = (id: string, visited: string[] = []): PanelState => ({
  selection: { id, tab: 'content' },
  visitedIds: new Set(visited),
});

describe('selectField', () => {
  it('opens a field when nothing is open', () => {
    expect(selectField(closedPanel, 'a', 'content')).toEqual(openOn('a'));
  });

  it('marks the field it leaves as visited', () => {
    expect(selectField(openOn('a'), 'b', 'logic')).toEqual({
      selection: { id: 'b', tab: 'logic' },
      visitedIds: new Set(['a']),
    });
  });

  it('does not mark a field as visited when only the tab changes', () => {
    expect(selectField(openOn('a'), 'a', 'logic')).toEqual({
      selection: { id: 'a', tab: 'logic' },
      visitedIds: new Set(),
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
      visitedIds: new Set(['x', 'a']),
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

describe('followNewId', () => {
  it('keeps the settings open when the open field gets a new id', () => {
    expect(followNewId(openOn('a', ['x']), 'a', 'a2')).toEqual(
      openOn('a2', ['x'])
    );
  });

  it('leaves the panel alone when another field gets a new id', () => {
    const panel = openOn('a');

    expect(followNewId(panel, 'b', 'b2')).toBe(panel);
  });
});
