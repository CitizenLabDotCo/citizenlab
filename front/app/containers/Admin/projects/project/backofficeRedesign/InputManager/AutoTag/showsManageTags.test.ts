import showsManageTags from './showsManageTags';

describe('showsManageTags', () => {
  it('shows while there are tags', () => {
    expect(showsManageTags({ shownCount: 2, hasPendingDelete: false })).toBe(
      true
    );
  });

  it('stays while the last tag waits to be deleted, so Undo stays', () => {
    expect(showsManageTags({ shownCount: 0, hasPendingDelete: true })).toBe(
      true
    );
  });

  it('is hidden without tags', () => {
    expect(showsManageTags({ shownCount: 0, hasPendingDelete: false })).toBe(
      false
    );
  });
});
