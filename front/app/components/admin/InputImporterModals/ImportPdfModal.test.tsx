import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ImportPdfModal from './ImportPdfModal';

jest.mock('hooks/useLocale');
jest.mock('hooks/useAppConfigurationLocales', () =>
  jest.fn(() => ['en', 'nl-BE'])
);
jest.mock('api/phases/usePhase', () => () => ({
  data: { data: { attributes: { participation_method: 'native_survey' } } },
}));
jest.mock('api/import_ideas/useAddImportedIdeasAsync', () => () => ({
  mutateAsync: jest.fn(),
  isPending: false,
}));
jest.mock('components/admin/FormSync/PDFExportModal', () => () => null);

const renderModal = (variant?: 'panel') =>
  render(
    <ImportPdfModal
      projectId="project-1"
      phaseId="phase-1"
      open
      onClose={() => undefined}
      variant={variant}
    />
  );

describe('ImportPdfModal in the new back office', () => {
  it('names the form languages and asks for the pages per form only for several forms', async () => {
    renderModal('panel');

    expect(
      screen.getByRole('button', { name: /Form language/ })
    ).toHaveTextContent('English');
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
    expect(
      screen.queryByRole('textbox', { name: /pages per single form/i })
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('checkbox', { name: /multiple scanned forms/ })
    );
    expect(
      screen.getByRole('textbox', { name: /pages per single form/i })
    ).toBeVisible();
  });
});
