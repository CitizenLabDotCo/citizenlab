import React from 'react';

import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import OfflineFormsButton from './OfflineFormsButton';

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'project-1', phaseId: 'phase-1' }),
}));
jest.mock('@tanstack/react-router', () => ({
  ...jest.requireActual('@tanstack/react-router'),
  useRouter: () => ({ buildLocation: () => ({ href: '/importer' }) }),
}));

const phaseWith = (channels: IPhaseData['attributes']['channels']) => ({
  ...phasesData[0],
  attributes: { ...phasesData[0].attributes, channels },
});

describe('OfflineFormsButton', () => {
  it('is hidden while paper forms and spreadsheets are off', () => {
    render(<OfflineFormsButton phase={phaseWith(['email'])} label="Import" />);

    expect(
      screen.queryByRole('button', { name: 'Import' })
    ).not.toBeInTheDocument();
  });

  it('offers only the spreadsheet while paper forms are off', async () => {
    render(
      <OfflineFormsButton phase={phaseWith(['spreadsheet'])} label="Import" />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Import' }));

    expect(screen.getByLabelText('Import file')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Download the Excel template')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Import scans')).not.toBeInTheDocument();
  });

  it('offers scans while paper forms are on', async () => {
    render(<OfflineFormsButton phase={phaseWith(['paper'])} label="Import" />);
    await userEvent.click(screen.getByRole('button', { name: 'Import' }));

    expect(screen.getByLabelText('Import scans')).toBeInTheDocument();
    expect(screen.queryByLabelText('Import file')).not.toBeInTheDocument();
  });
});
