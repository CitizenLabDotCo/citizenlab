import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdea } from 'api/ideas/types';
import { IPhase } from 'api/phases/types';
import { IUser } from 'api/users/types';

import { MAXIMUM, MINIMUM } from '../Fields/SentimentScaleField/constants';
import { addPrefix } from '../util';

export const getInitialData = (
  draftIdea: IIdea | undefined,
  authUser: IUser | undefined | null,
  phase: IPhase
) => {
  const initialFormData = draftIdea?.data.attributes ?? {};
  const customFieldValues = authUser?.data.attributes.custom_field_values;

  if (phase.data.attributes.user_fields_in_form_enabled && customFieldValues) {
    return {
      ...initialFormData,
      ...addPrefix(customFieldValues),
    };
  }

  return initialFormData;
};

// The popup and the widget show one question. Their link to the survey carries
// the answer the resident clicked there, so the form can open with it selected.
export const parseAnswerParams = (
  customFields: IFlatCustomField[] | undefined,
  fieldId: string | undefined,
  value: string | undefined
): { field: IFlatCustomField; value: number } | undefined => {
  const field = customFields?.find(({ id }) => id === fieldId);
  if (field?.input_type !== 'sentiment_linear_scale') return undefined;

  // Anyone can change a link, so a value the scale does not have is ignored.
  const answer = Number(value);
  const isOnScale =
    Number.isInteger(answer) && answer >= MINIMUM && answer <= MAXIMUM;

  return isOnScale ? { field, value: answer } : undefined;
};
