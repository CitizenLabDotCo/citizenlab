import { mixed, TestContext } from 'yup';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  DisplayConditionError,
  displayConditionError,
} from 'components/FormBuilder/displayConditions';
import { jumpError, jumpsOf } from 'components/FormBuilder/edit/jumps';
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
  'sentiment_linear_scale',
];

const formFields = (context: TestContext): IFlatCustomField[] | undefined =>
  context.from?.find((ancestor) => ancestor.value?.customFields)?.value
    .customFields;

// A display condition must use earlier questions and list answers; rules and
// the next page must go to a page after the field. With advanced logic, the
// logic modal edits a page's jumps directly, so each must also list answers
// when its operator needs them.
//
// displayMessages is null when advanced logic is switched off for the
// platform (see createValidationSchema): display conditions are then not
// checked at all.
const validateLogic = (
  message: string,
  displayMessages: Record<DisplayConditionError, string> | null
) =>
  mixed()
    .test('display condition', (_value, context) => {
      if (!displayMessages) return true;

      const fields = formFields(context);
      const field: IFlatCustomField | undefined = context.parent;
      const error = fields && field && displayConditionError(field, fields);
      return error
        ? context.createError({ message: displayMessages[error] })
        : true;
    })
    .test('page jumps', (_value, context) => {
      if (!displayMessages) return true;

      const fields = formFields(context);
      const field: IFlatCustomField | undefined = context.parent;
      if (!fields || field?.input_type !== 'page') return true;

      const errors = jumpsOf(field).map((jump) =>
        jumpError(fields, field.id, jump)
      );
      if (errors.includes('target')) return context.createError({ message });
      if (errors.includes('answers')) {
        return context.createError({ message: displayMessages.answers });
      }
      return true;
    })
    .test('rules reference prior pages', message, (_value, context) => {
      const fields = formFields(context);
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
