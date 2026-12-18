import React, { useState } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useFormSubmissionCount from 'api/submission_count/useSubmissionCount';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';
import SuccessFeedback from 'components/HookForm/Feedback/SuccessFeedback';
import Error from 'components/UI/Error';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

type FormStatusProps = {
  successMessageIsVisible: boolean;
  isSubmitting: boolean;
  setSuccessMessageIsVisible: (visible: boolean) => void;
  builderConfig: ResolvedFormBuilderConfig;
  projectId: string;
  phaseId: string;
  isDirty: boolean;
  hasErrors: boolean;
  // Errors that aren't about logic, which get the general message.
  hasOtherErrors: boolean;
  // The numbers of the pages with invalid logic, and of the questions with
  // invalid logic of their own, in form order.
  logicErrorPages: number[];
  logicErrorQuestions: number[];
  staleData: boolean;
};

const FormStatus = ({
  successMessageIsVisible,
  isSubmitting,
  setSuccessMessageIsVisible,
  builderConfig: {
    formSavedSuccessMessage,
    getWarningNotice,
    getAccessRightsNotice,
  },
  projectId,
  phaseId,
  isDirty,
  hasErrors,
  hasOtherErrors,
  logicErrorPages,
  logicErrorQuestions,
  staleData,
}: FormStatusProps) => {
  const { data: submissionCount } = useFormSubmissionCount({
    phaseId,
  });
  const { formatMessage, formatList } = useIntl();
  const [accessRightsMessageIsVisible, setAccessRightsMessageIsVisible] =
    useState(true);

  const handleAccessRightsClose = () => setAccessRightsMessageIsVisible(false);

  if (!submissionCount) {
    return null;
  }

  const editedAndCorrect = !isSubmitting && isDirty && !hasErrors;
  const showSuccessMessage =
    successMessageIsVisible && !editedAndCorrect && !hasErrors;
  const totalSubmissions = submissionCount.data.attributes.totalSubmissions;
  const showWarningNotice = totalSubmissions > 0;

  const showWarnings = () => {
    if (editedAndCorrect) {
      return (
        <Box mb="8px">
          <Warning>{formatMessage(messages.unsavedChanges)}</Warning>
        </Box>
      );
    } else if (showWarningNotice && getWarningNotice) {
      return getWarningNotice();
    } else if (
      !hasErrors &&
      !successMessageIsVisible &&
      getAccessRightsNotice &&
      accessRightsMessageIsVisible
    ) {
      return getAccessRightsNotice(projectId, phaseId, handleAccessRightsClose);
    }
    return null;
  };

  return (
    <>
      <Warning mb="8px">{formatMessage(messages.dragAndDrop)}</Warning>

      {showWarnings()}

      {hasErrors &&
        (staleData || hasOtherErrors || logicErrorPages.length === 0) && (
          <Box mb="8px">
            <Error
              marginTop="8px"
              marginBottom="8px"
              text={formatMessage(
                staleData
                  ? messages.staleDataErrorMessage
                  : messages.errorMessage
              )}
              scrollIntoView={false}
            />
          </Box>
        )}

      {!staleData && logicErrorPages.length > 0 && (
        <Box mb="8px">
          <Error
            marginTop="8px"
            marginBottom="8px"
            text={formatMessage(messages.logicErrorMessage, {
              pageCount: logicErrorPages.length,
              pages: formatList(logicErrorPages.map(String)),
              questionCount: logicErrorQuestions.length,
              questions: formatList(logicErrorQuestions.map(String)),
            })}
            scrollIntoView={false}
          />
        </Box>
      )}

      {showSuccessMessage && (
        <SuccessFeedback
          successMessage={formatMessage(formSavedSuccessMessage)}
          closeSuccessMessage={() => setSuccessMessageIsVisible(false)}
        />
      )}
    </>
  );
};

export default FormStatus;
