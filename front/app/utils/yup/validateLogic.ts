import { mixed } from 'yup';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  QuestionRule,
  isTargetAfter,
  pageNext,
  questionRules,
} from 'components/FormBuilder/edit/logic';

export const isRuleValid = (
  rule: QuestionRule | undefined,
  fieldBeingValidatedId: string,
  fields: IFlatCustomField[]
) => !rule || isTargetAfter(fields, fieldBeingValidatedId, rule.goto);

export const isPageRuleValid = (
  fields: IFlatCustomField[],
  sourcePageId: string,
  nextPageId?: string
) => isTargetAfter(fields, sourcePageId, nextPageId);

const QUESTION_TYPES_WITH_RULES = [
  'multiselect',
  'multiselect_image',
  'select',
  'linear_scale',
  'rating',
];

// Rules and the next page must go to a page after the field.
const validateLogic = (message: string) =>
  mixed().test('rules reference prior pages', message, (_value, context) => {
    const fields: IFlatCustomField[] | undefined = context.from?.find(
      (ancestor) => ancestor.value?.customFields
    )?.value.customFields;
    const field: IFlatCustomField | undefined = context.parent;
    if (!fields || !field) return true;

    if (field.input_type === 'page') {
      return isPageRuleValid(fields, field.id, pageNext(fields, field));
    }
    if (QUESTION_TYPES_WITH_RULES.includes(field.input_type)) {
      return questionRules(fields, field.id).every((rule) =>
        isRuleValid(rule, field.id, fields)
      );
    }
    return true;
  });

export default validateLogic;
