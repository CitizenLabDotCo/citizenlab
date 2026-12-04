import { object, array } from 'yup';

import { IFlatCustomField, QuestionRuleType } from 'api/custom_fields/types';

import {
  DisplayConditionError,
  displayConditionError,
} from 'components/FormBuilder/displayConditions';

import { isNilOrError } from 'utils/helperUtils';

export const isRuleValid = (
  rule: QuestionRuleType | undefined,
  fieldBeingValidatedId: string,
  fields: IFlatCustomField[]
) => {
  if (rule === undefined) {
    return true;
  }

  const indexOfTargetPage = fields.findIndex(
    (field) => field.id === rule.goto_page_id
  );
  const indexOfSourceField = fields.findIndex(
    (field) => field.id === fieldBeingValidatedId
  );
  return indexOfTargetPage > indexOfSourceField;
};

export const isPageRuleValid = (
  fields: IFlatCustomField[],
  sourcePageId: string,
  nextPageId?: string
) => {
  if (!nextPageId) {
    return true;
  }
  const indexOfTargetPage = fields.findIndex(
    (field) => field.id === nextPageId
  );
  const indexOfSourceField = fields.findIndex(
    (field) => field.id === sourcePageId
  );
  return indexOfTargetPage > indexOfSourceField;
};

const validateLogic = (
  message: string,
  displayMessages: Record<DisplayConditionError, string>
) => {
  return object({
    rules: array(object()),
  })
    .test('display condition', (_value, context) => {
      const fields: IFlatCustomField[] | undefined =
        context.from?.[2]?.value.customFields;
      const error = fields && displayConditionError(context.parent, fields);
      return error
        ? context.createError({ message: displayMessages[error] })
        : true;
    })
    .when('input_type', ([input_type], schema) => {
      if (
        [
          'multiselect',
          'multiselect_image',
          'select',
          'linear_scale',
          'rating',
        ].includes(input_type)
      ) {
        return schema.test(
          'rules reference prior pages',
          message,
          (value, obj) => {
            // Extract current state of customFields
            const fields = obj.from?.[2].value.customFields;

            // TODO: Fix this the next time the file is edited.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            if (!isNilOrError(obj) && value && fields) {
              // TODO: Fix this the next time the file is edited.
              // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
              return (value.rules || []).every((rule) =>
                isRuleValid(rule as any, obj.parent.id, fields)
              );
            }
            return true;
          }
        );
      } else if (input_type === 'page') {
        return schema.test(
          'rules reference prior pages',
          message,
          (value, obj) => {
            const fields = obj.from?.[2].value.customFields;

            // TODO: Fix this the next time the file is edited.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            if (!isNilOrError(obj) && (value as any)?.next_page_id && fields) {
              return isPageRuleValid(
                fields,
                obj.parent.id,
                (value as any).next_page_id
              );
            }
            return true;
          }
        );
      }
      return schema;
    });
};

export default validateLogic;
