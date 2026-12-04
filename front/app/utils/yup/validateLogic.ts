import { object, array } from 'yup';

import { IFlatCustomField, QuestionRuleType } from 'api/custom_fields/types';

import { isDisplayConditionValid } from 'components/FormBuilder/displayConditions';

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

const validateLogic = (message: string, displayMessage: string) => {
  return object({
    rules: array(object()),
  })
    .test(
      'display condition uses earlier questions',
      displayMessage,
      (_value, obj) => {
        const fields: IFlatCustomField[] | undefined =
          obj.from?.[2]?.value.customFields;
        return !fields || isDisplayConditionValid(obj.parent, fields);
      }
    )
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
