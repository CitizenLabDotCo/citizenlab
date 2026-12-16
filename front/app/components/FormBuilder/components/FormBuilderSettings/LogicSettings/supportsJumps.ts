import { IFlatCustomField } from 'api/custom_fields/types';

import { questionRules } from 'components/FormBuilder/edit/logic';

// Whether rules can send respondents to another page from this field. Any
// question or page can have a display condition.
export const supportsJumps = (
  field: IFlatCustomField,
  fields: IFlatCustomField[],
  { advancedLogic }: { advancedLogic: boolean }
) => {
  if (field.input_type === 'page') return field.key !== 'form_end';
  if (['linear_scale', 'select', 'rating'].includes(field.input_type)) {
    return true;
  }
  // Newer trigger types; number and matrix rules also need the logic modal's
  // rule order and statement picker.
  if (
    ['sentiment_linear_scale', 'number', 'matrix_linear_scale'].includes(
      field.input_type
    )
  ) {
    return advancedLogic;
  }

  // For backwards compatibility (pre-2026), multiselect and
  // multiselect_image only keep jumps they already have.
  return (
    ['multiselect', 'multiselect_image'].includes(field.input_type) &&
    questionRules(fields, field.id).length > 0 &&
    field.created_at < '2026-01-18'
  );
};
