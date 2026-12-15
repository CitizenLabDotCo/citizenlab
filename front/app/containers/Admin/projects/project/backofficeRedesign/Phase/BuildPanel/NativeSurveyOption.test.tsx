import React from 'react';

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

import RadioGroup from 'design-system/RadioGroup';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import NativeSurveyOption from './NativeSurveyOption';

let mockFields: { enabled: boolean; input_type: string }[] | undefined;

jest.mock('api/custom_fields/useCustomFields', () => () => ({
  data: mockFields,
}));

jest.mock('hooks/useLocale', () => () => 'en');

jest.mock(
  'components/admin/FormSync/PDFExportModal',
  () =>
    ({ phaseId, formType }: { phaseId: string; formType: string }) =>
      <div role="dialog" aria-label={`Download ${formType} ${phaseId}`} />
);

const onAddQuestions = jest.fn();

const renderOption = async () => {
  const root = createRootRoute({
    component: () => (
      <RadioGroup aria-label="Survey method" value="native_survey">
        <NativeSurveyOption
          projectId="project-id"
          phaseId="phase-id"
          title="Survey"
          description="Survey description"
          onAddQuestions={onAddQuestions}
        />
      </RadioGroup>
    ),
  });
  const surveyFormRoute = createRoute({
    getParentRoute: () => root,
    path: '/$locale/admin/projects/$projectId/phases/$phaseId/survey-form',
  });
  const router = createRouter({
    routeTree: root.addChildren([surveyFormRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await router.load();

  return render(<RouterProvider router={router} />);
};

describe('NativeSurveyOption', () => {
  beforeEach(() => onAddQuestions.mockClear());

  it('labels a configured survey Edit survey and opens the setup', async () => {
    mockFields = [{ enabled: true, input_type: 'text' }];
    await renderOption();

    await userEvent.click(screen.getByRole('button', { name: 'Edit survey' }));
    expect(onAddQuestions).toHaveBeenCalledTimes(1);
  });

  it('opens the download window of the survey from the download icon', async () => {
    mockFields = [{ enabled: true, input_type: 'text' }];
    await renderOption();

    expect(
      screen.queryByRole('dialog', { name: 'Download survey phase-id' })
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Download form' })
    );
    expect(
      screen.getByRole('dialog', { name: 'Download survey phase-id' })
    ).toBeInTheDocument();
  });

  it('offers Add questions when there are no enabled questions', async () => {
    mockFields = [
      { enabled: true, input_type: 'page' },
      { enabled: false, input_type: 'text' },
    ];
    await renderOption();

    expect(
      screen.queryByRole('button', { name: 'Edit survey' })
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Add questions' })
    );
    expect(onAddQuestions).toHaveBeenCalledTimes(1);
  });

  it('does not offer a form action before questions have loaded', async () => {
    mockFields = undefined;
    await renderOption();

    expect(
      screen.queryByRole('button', { name: 'Edit survey' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add questions' })
    ).not.toBeInTheDocument();
  });
});
