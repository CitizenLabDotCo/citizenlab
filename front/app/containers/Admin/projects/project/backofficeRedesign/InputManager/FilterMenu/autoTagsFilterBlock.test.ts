import autoTagsFilterBlock from './autoTagsFilterBlock';

describe('autoTagsFilterBlock', () => {
  it('waits for the auto tags to load', () => {
    expect(
      autoTagsFilterBlock({
        autoTagIds: undefined,
        selected: [],
        isLocked: false,
      })
    ).toBeUndefined();
  });

  it('says to run Auto-tag when the phase has none', () => {
    expect(
      autoTagsFilterBlock({ autoTagIds: [], selected: [], isLocked: false })
    ).toBe('beforeRun');
  });

  it('says the plan lacks Auto-tag rather than to run it', () => {
    expect(
      autoTagsFilterBlock({ autoTagIds: [], selected: [], isLocked: true })
    ).toBe('locked');
  });

  it('stays open while auto tags are picked, or once there are some', () => {
    expect(
      autoTagsFilterBlock({ autoTagIds: [], selected: ['a'], isLocked: false })
    ).toBeUndefined();
    expect(
      autoTagsFilterBlock({ autoTagIds: ['a'], selected: [], isLocked: true })
    ).toBeUndefined();
  });
});
