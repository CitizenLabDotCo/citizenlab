import { TCustomFieldCode } from 'api/user_custom_fields/types';
import useUserCustomFields from 'api/user_custom_fields/useUserCustomFields';

// The registration fields the list can be filtered on, when the platform has
// them enabled; found by code, as the AI analysis does.
const useAuthorFields = () => {
  const { data: fields, isLoading } = useUserCustomFields();
  const enabled = (code: TCustomFieldCode) =>
    fields?.data.find(
      (field) => field.attributes.code === code && field.attributes.enabled
    );

  return {
    gender: enabled('gender'),
    domicile: enabled('domicile'),
    birthyear: enabled('birthyear'),
    // Until then no field is known: a filter on one can't be applied yet.
    isLoading,
  };
};

export default useAuthorFields;
