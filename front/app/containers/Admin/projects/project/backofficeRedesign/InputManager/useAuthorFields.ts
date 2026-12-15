import { TCustomFieldCode } from 'api/user_custom_fields/types';
import useUserCustomFields from 'api/user_custom_fields/useUserCustomFields';

// The registration fields the list can be filtered on, found by code, as the
// AI analysis does. A disabled or hidden field counts too: its answers are
// still stored, and the API filters on them. Admins get every field; project
// and folder moderators only the enabled, visible ones (the API's rule), so
// for them a disabled field's filter is not offered and not applied.
const useAuthorFields = () => {
  const { data: fields, isLoading } = useUserCustomFields();
  const byCode = (code: TCustomFieldCode) =>
    fields?.data.find((field) => field.attributes.code === code);

  return {
    gender: byCode('gender'),
    domicile: byCode('domicile'),
    birthyear: byCode('birthyear'),
    // Until then no field is known: a filter on one can't be applied yet.
    isLoading,
  };
};

export default useAuthorFields;
