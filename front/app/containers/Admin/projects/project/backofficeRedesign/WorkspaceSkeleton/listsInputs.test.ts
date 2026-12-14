import listsInputs from './listsInputs';

const manage = '/en/admin/projects/project-1/phases/phase-1';

describe('listsInputs', () => {
  it('is true for the idea and survey lists', () => {
    expect(listsInputs(`${manage}/ideas`, 'ideation')).toBe(true);
    expect(listsInputs(`${manage}/ideas/`, 'native_survey')).toBe(true);
    expect(listsInputs(`${manage}/ideas`, undefined)).toBe(true);
  });

  it('is false for volunteering, with or without a trailing slash', () => {
    expect(listsInputs(`${manage}/volunteering`, 'volunteering')).toBe(false);
    expect(listsInputs(`${manage}/volunteering/`, undefined)).toBe(false);
  });

  it('is false for Common Ground', () => {
    expect(listsInputs(`${manage}/ideas`, 'common_ground')).toBe(false);
  });
});
