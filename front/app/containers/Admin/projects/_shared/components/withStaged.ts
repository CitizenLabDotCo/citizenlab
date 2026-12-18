import { IPermissionData } from 'api/permissions/types';

import { Changes } from 'components/admin/ActionForm/types';

/** The permission as it will be once the staged changes are saved. */
const withStaged = (
  permission: IPermissionData,
  staged: Changes
): IPermissionData => {
  const { group_ids, user_fields_in_form, ...attributes } = staged;

  // The form reads the placement from its descriptor, which the API derives
  // from the saved value; the staged value has to show through it too.
  const user_fields_in_form_descriptor =
    user_fields_in_form === undefined
      ? permission.attributes.user_fields_in_form_descriptor
      : {
          ...permission.attributes.user_fields_in_form_descriptor,
          value: user_fields_in_form,
        };

  return {
    ...permission,
    attributes: {
      ...permission.attributes,
      ...attributes,
      user_fields_in_form_descriptor,
    },
    relationships: group_ids
      ? {
          ...permission.relationships,
          groups: { data: group_ids.map((id) => ({ id, type: 'group' })) },
        }
      : permission.relationships,
  };
};

export default withStaged;
