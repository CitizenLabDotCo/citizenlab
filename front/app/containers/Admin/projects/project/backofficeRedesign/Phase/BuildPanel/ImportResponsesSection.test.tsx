import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ImportResponsesSection from './ImportResponsesSection';

let mockFlags = { import_printed_forms: true, input_importer: true };
jest.mock(
  'hooks/useFeatureFlag',
  () =>
    ({ name }: { name: string }) =>
      name === 'input_importer'
        ? mockFlags.input_importer
        : mockFlags.import_printed_forms
);

jest.mock('components/admin/FormSync/PDFExportModal', () => () => null);

const props = {
  pdfImportSupported: true,
  onImportScans: jest.fn(),
  onImportFile: jest.fn(),
};

describe('ImportResponsesSection', () => {
  beforeEach(() => {
    mockFlags = { import_printed_forms: true, input_importer: true };
    props.onImportScans.mockClear();
    props.onImportFile.mockClear();
  });

  it('offers the downloads for a saved phase and hands each import to the modal', async () => {
    render(<ImportResponsesSection {...props} phaseId="phase-1" />);

    expect(screen.getByRole('button', { name: /Download PDF/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Template/ })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Import scans' }));
    await userEvent.click(screen.getByRole('button', { name: 'Import file' }));
    expect(props.onImportScans).toHaveBeenCalledTimes(1);
    expect(props.onImportFile).toHaveBeenCalledTimes(1);
  });

  it('has nothing to download before the phase is saved', () => {
    render(<ImportResponsesSection {...props} />);

    expect(
      screen.queryByRole('button', { name: /Download PDF/ })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Template/ })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import file' })).toBeVisible();
  });

  it('keeps the imports from running when the plan does not include them', async () => {
    mockFlags = { import_printed_forms: false, input_importer: false };
    render(<ImportResponsesSection {...props} phaseId="phase-1" />);

    await userEvent.click(screen.getByRole('button', { name: 'Import scans' }));
    await userEvent.click(screen.getByRole('button', { name: 'Import file' }));
    expect(props.onImportScans).not.toHaveBeenCalled();
    expect(props.onImportFile).not.toHaveBeenCalled();
  });
});
