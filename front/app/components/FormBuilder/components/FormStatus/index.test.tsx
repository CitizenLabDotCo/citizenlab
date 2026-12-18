import React from 'react';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { render, screen } from 'utils/testUtils/rtl';

import FormStatus from '.';

jest.mock('api/submission_count/useSubmissionCount', () =>
  jest.fn(() => ({
    data: { data: { attributes: { totalSubmissions: 0 } } },
  }))
);

const message = { id: 'test', defaultMessage: 'Saved' };

const builderConfig: ResolvedFormBuilderConfig = {
  type: 'survey',
  formBuilderTitle: message,
  viewFormLinkCopy: message,
  formSavedSuccessMessage: message,
  toolboxFieldsToInclude: [],
  displayBuiltInFields: false,
  builtInFields: [],
  showStatusBadge: false,
  goBackUrl: '',
  isLogicEnabled: true,
  isParticipationPublic: false,
};

const GENERAL_ERROR =
  'There is a problem, please fix the issue to be able to save your changes';

const renderStatus = (props: {
  hasOtherErrors: boolean;
  logicErrorPages: number[];
}) =>
  render(
    <FormStatus
      successMessageIsVisible={false}
      setSuccessMessageIsVisible={jest.fn()}
      isSubmitting={false}
      builderConfig={builderConfig}
      projectId="projectId"
      phaseId="phaseId"
      isDirty
      hasErrors
      staleData={false}
      {...props}
    />
  );

describe('FormStatus', () => {
  it('names the pages with invalid logic instead of the general message', () => {
    renderStatus({ hasOtherErrors: false, logicErrorPages: [2, 4] });

    expect(
      screen.getByText(
        'Invalid logic on pages 2 and 4. Fix the rules marked in red to save your changes.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(GENERAL_ERROR)).not.toBeInTheDocument();
  });

  it('speaks of one page', () => {
    renderStatus({ hasOtherErrors: false, logicErrorPages: [2] });

    expect(screen.getByText(/^Invalid logic on page 2\./)).toBeInTheDocument();
  });

  it('shows the general message too when there are other errors', () => {
    renderStatus({ hasOtherErrors: true, logicErrorPages: [2] });

    expect(screen.getByText(GENERAL_ERROR)).toBeInTheDocument();
    expect(screen.getByText(/^Invalid logic on page 2\./)).toBeInTheDocument();
  });
});
