import { phasePermissionsData } from 'api/phase_permissions/__mocks__/usePhasePermissions';

import withStaged from './withStaged';

const permission = {
  ...phasePermissionsData,
  attributes: {
    ...phasePermissionsData.attributes,
    user_fields_in_form_descriptor: {
      value: false,
      locked: false,
      explanation: null,
    },
  },
};

describe('withStaged', () => {
  it('leaves the permission as it is without staged changes', () => {
    expect(withStaged(permission, {})).toEqual(permission);
  });

  it('shows a staged attribute on top of the saved one', () => {
    const result = withStaged(permission, { permitted_by: 'everyone' });

    expect(result.attributes.permitted_by).toBe('everyone');
  });

  it('shows a staged placement through the placement descriptor', () => {
    const result = withStaged(permission, { user_fields_in_form: true });

    expect(result.attributes.user_fields_in_form_descriptor).toEqual({
      value: true,
      locked: false,
      explanation: null,
    });
  });

  it('shows staged groups as the permission groups', () => {
    const result = withStaged(permission, { group_ids: ['g1', 'g2'] });

    expect(result.relationships.groups.data).toEqual([
      { id: 'g1', type: 'group' },
      { id: 'g2', type: 'group' },
    ]);
  });
});
