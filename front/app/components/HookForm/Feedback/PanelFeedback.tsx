import React from 'react';

import { useFormContext } from 'react-hook-form';

import Banner from 'design-system/Banner';
import Text from 'design-system/Text';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import {
  findErrorMessageDescriptor,
  getApiErrorValues,
  TFieldName,
} from 'components/UI/Error';

import { useIntl } from 'utils/cl-intl';
import { isCLError } from 'utils/errorUtils';
import { isObject } from 'utils/helperUtils';

import messages from './messages';

const messageOf = (value: unknown) =>
  isObject(value) && typeof value.message === 'string' && value.message
    ? value.message
    : undefined;

// The form errors of a design-system dialog, with the same messages as
// Feedback shows in the legacy forms.
const PanelFeedback = () => {
  const { formatMessage } = useIntl();
  const { data: appConfiguration } = useAppConfiguration();
  const {
    formState: { errors, isSubmitted, isSubmitSuccessful },
  } = useFormContext();

  if (!isSubmitted || isSubmitSuccessful) return null;

  if (errors.submissionError) {
    return (
      <Banner tone="error">
        <Text variant="uiStrong">
          {formatMessage(messages.submissionErrorTitle)}
        </Text>
        <Text variant="ui">{formatMessage(messages.submissionErrorText)}</Text>
      </Banner>
    );
  }

  const fieldMessages = Object.entries(errors).flatMap(([field, error]) => {
    const message = messageOf(error);
    if (message) return [{ field, message }];

    if (isCLError(error)) {
      // The API names the field an error is about.
      const descriptor = findErrorMessageDescriptor(
        field as TFieldName,
        error.error
      );
      return [
        {
          field,
          message:
            descriptor &&
            formatMessage(
              descriptor,
              getApiErrorValues(error, appConfiguration)
            ),
        },
      ];
    }

    // A multilingual field reports its first language's error.
    const firstLocaleMessage = isObject(error)
      ? messageOf(Object.values(error)[0])
      : undefined;
    return firstLocaleMessage ? [{ field, message: firstLocaleMessage }] : [];
  });

  if (fieldMessages.length === 0) return null;

  return (
    <Banner tone="error">
      <Text variant="uiStrong">{formatMessage(messages.errorTitle)}</Text>
      {fieldMessages.map(
        ({ field, message }) =>
          message && (
            <Text key={field} variant="ui">
              {message}
            </Text>
          )
      )}
    </Banner>
  );
};

export default PanelFeedback;
