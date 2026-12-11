import { STEP_COUNT, toSteps } from './steps';

describe('toSteps', () => {
  it('keeps the texts of a step and drops the ones that are not multilocs', () => {
    expect(
      toSteps([
        { id: 'a', titleMultiloc: { en: 'You speak' }, textMultiloc: 3 },
      ])
    ).toEqual([
      { id: 'a', titleMultiloc: { en: 'You speak' }, textMultiloc: undefined },
    ]);
  });

  it(`keeps at most ${STEP_COUNT} steps`, () => {
    const stored = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
    expect(toSteps(stored)).toHaveLength(STEP_COUNT);
  });
});
