import { IFlatCustomField } from 'api/custom_fields/types';

import { conditionsOf } from 'utils/formLogic/conditions';
import { Jump } from 'utils/formLogic/types';

const usedByAJump = (fields: IFlatCustomField[], fieldId: string) =>
  fields.some(
    (field) =>
      field.input_type === 'page' &&
      Array.isArray(field.logic.jumps) &&
      field.logic.jumps.some((jump: Jump) =>
        conditionsOf(jump.when).some((condition) => condition.field === fieldId)
      )
  );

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
  // Newer trigger types; their rules can overlap, so they also need the logic
  // modal's rule order (and for matrix, its statement picker).
  if (
    ['sentiment_linear_scale', 'number', 'matrix_linear_scale'].includes(
      field.input_type
    )
  ) {
    return advancedLogic;
  }

  if (!['multiselect', 'multiselect_image'].includes(field.input_type)) {
    return false;
  }
  // Without advanced logic, multiple choice questions created before
  // 2026-01-18 keep the jumps they already have (UpdateAllService's
  // legacy_multiselect_jumps?).
  return (
    advancedLogic ||
    (field.created_at < '2026-01-18' && usedByAJump(fields, field.id))
  );
};
