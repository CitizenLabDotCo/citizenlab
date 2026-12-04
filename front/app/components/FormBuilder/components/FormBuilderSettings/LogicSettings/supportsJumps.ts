import { IFlatCustomField } from 'api/custom_fields/types';

// Whether rules can send respondents to another page from this field. Any
// question or page can have a display condition.
export const supportsJumps = (field: IFlatCustomField) => {
  if (field.input_type === 'page') return field.key !== 'form_end';
  if (['linear_scale', 'select', 'rating'].includes(field.input_type)) {
    return true;
  }

  // For backwards compatibility (pre-2026), multiselect and
  // multiselect_image only keep jumps they already have.
  const fieldHasRules = !!field.logic.rules && field.logic.rules.length > 0;
  return (
    ['multiselect', 'multiselect_image'].includes(field.input_type) &&
    fieldHasRules &&
    field.created_at < '2026-01-18'
  );
};
