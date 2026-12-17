import { IFlatCustomField } from 'api/custom_fields/types';

import { conditionsOf } from 'utils/formLogic/conditions';
import { JUMP_SOURCES } from 'utils/formLogic/operators';
import { Jump } from 'utils/formLogic/types';

const MULTISELECT_JUMPS_CUTOFF = new Date('2026-01-18T00:00:00Z');

const usedByAJump = (fields: IFlatCustomField[], fieldId: string) =>
  fields.some(
    (field) =>
      field.input_type === 'page' &&
      Array.isArray(field.logic.jumps) &&
      field.logic.jumps.some((jump: Jump) =>
        conditionsOf(jump.when).some((condition) => condition.field === fieldId)
      )
  );

// Whether rules can send respondents to another page from this field
// (jump_sources in operators.json). Any question or page can have a display
// condition.
export const supportsJumps = (
  field: IFlatCustomField,
  fields: IFlatCustomField[],
  { advancedLogic }: { advancedLogic: boolean }
) => {
  if (field.key === 'form_end') return false;
  if (JUMP_SOURCES.always.includes(field.input_type)) return true;
  if (!JUMP_SOURCES.advanced.includes(field.input_type)) return false;
  // Without advanced logic, multiple choice questions created before
  // 2026-01-18 keep the jumps they already have (UpdateAllService's
  // legacy_multiselect_jumps?).
  return (
    advancedLogic ||
    (['multiselect', 'multiselect_image'].includes(field.input_type) &&
      new Date(field.created_at) < MULTISELECT_JUMPS_CUTOFF &&
      usedByAJump(fields, field.id))
  );
};
