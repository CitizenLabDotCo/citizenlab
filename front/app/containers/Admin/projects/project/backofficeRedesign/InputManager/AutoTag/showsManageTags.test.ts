import showsManageTags from './showsManageTags';

describe('showsManageTags', () => {
  it('shows while there are tags', () => {
    expect(
      showsManageTags({
        isRunning: false,
        shownCount: 2,
        hasPendingDelete: false,
      })
    ).toBe(true);
  });

  it('stays while the last tag waits to be deleted, so Undo stays', () => {
    expect(
      showsManageTags({
        isRunning: false,
        shownCount: 0,
        hasPendingDelete: true,
      })
    ).toBe(true);
  });

  it('is hidden without tags', () => {
    expect(
      showsManageTags({
        isRunning: false,
        shownCount: 0,
        hasPendingDelete: false,
      })
    ).toBe(false);
  });

  it('is hidden during an Auto-tag run, as the tag list was', () => {
    expect(
      showsManageTags({
        isRunning: true,
        shownCount: 4,
        hasPendingDelete: false,
      })
    ).toBe(false);
  });
});
