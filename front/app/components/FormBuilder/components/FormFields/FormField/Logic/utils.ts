import { SupportedLocale } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

import { scalePointLabel } from 'components/FormBuilder/displayConditions';

import { isNilOrError } from 'utils/helperUtils';

export const getLinearOrRatingOptions = (maximum: number) => {
  const linearScaleOptionArray = Array.from(
    { length: maximum },
    (_, i) => i + 1
  );
  const answers = linearScaleOptionArray.map((option) => ({
    key: option,
    label: option.toString(),
  }));
  return answers;
};

export const getTitleFromAnswerId = (
  field: IFlatCustomField,
  answerId: string | number | undefined,
  locale: SupportedLocale | undefined | null | Error
) => {
  if (answerId && !isNilOrError(locale)) {
    // A number is a scale value: its label for sentiment, else the number.
    if (typeof answerId === 'number') {
      return scalePointLabel(field, answerId)?.[locale] || answerId.toString();
    }
    // Otherwise this is an option ID, return the related option title
    // TODO: Fix this the next time the file is edited.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    const option = field?.options?.find((option) => option.id === answerId);
    return option?.title_multiloc[locale];
  }
  return undefined;
};

export const getTitleFromPageId = ({
  pageId,
  fieldNumbers,
  formCustomFields,
  pageMessage,
  lastPageMessage,
  pageNotInFormMessage,
}: {
  pageId: string | undefined;
  fieldNumbers: Record<string, number>;
  formCustomFields: IFlatCustomField[];
  pageMessage: string;
  lastPageMessage: string;
  pageNotInFormMessage: string;
}) => {
  if (!pageId) return;

  const lastCustomField = formCustomFields[formCustomFields.length - 1];
  if (pageId === lastCustomField.id) {
    return lastPageMessage;
  }

  if (!(pageId in fieldNumbers)) {
    return pageNotInFormMessage;
  }

  return `${pageMessage} ${fieldNumbers[pageId]}`;
};
