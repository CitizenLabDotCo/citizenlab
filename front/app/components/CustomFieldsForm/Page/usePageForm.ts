import { useState } from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { FieldValues, useForm } from 'react-hook-form';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import generateYupValidationSchema from '../generateYupSchema';

import { FormValues } from './types';

const usePageForm = ({
  pageQuestions,
  defaultValues,
  otherTextOptional,
  getVisibleQuestions,
  shouldFocusError = true,
}: {
  pageQuestions: IFlatCustomField[];
  defaultValues?: FormValues;
  otherTextOptional?: boolean;
  // Survey logic can hide questions of the page, depending on the answers.
  // Hidden questions are not validated, so they are never required.
  getVisibleQuestions?: (values: FieldValues) => IFlatCustomField[];
  shouldFocusError?: boolean;
}) => {
  const [showFormFeedback, setShowFormFeedback] = useState(false);
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const schemaFor = (questions: IFlatCustomField[]) =>
    generateYupValidationSchema({
      pageQuestions: questions,
      formatMessage,
      localize,
      otherTextOptional,
    });

  const methods = useForm<FieldValues>({
    mode: 'onBlur',
    resolver: getVisibleQuestions
      ? (values, context, options) =>
          yupResolver(schemaFor(getVisibleQuestions(values)))(
            values,
            context,
            options
          )
      : yupResolver(schemaFor(pageQuestions)),
    defaultValues,
    shouldFocusError,
  });

  return {
    methods,
    showFormFeedback,
    setShowFormFeedback,
  };
};

export default usePageForm;
