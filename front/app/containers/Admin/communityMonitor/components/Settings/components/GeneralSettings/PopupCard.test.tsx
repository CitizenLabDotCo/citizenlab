import React from 'react';

import { mockPhaseInformationData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import { triggerCommunityMonitorModal } from 'containers/App/ModalQueue/modals/CommunityMonitor/events';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import PopupCard from './PopupCard';

const mockUpdatePhase = jest.fn();
jest.mock('api/phases/useUpdatePhase', () => () => ({
  mutate: mockUpdatePhase,
}));

jest.mock('containers/App/ModalQueue/modals/CommunityMonitor/events', () => ({
  triggerCommunityMonitorModal: jest.fn(),
}));

const phaseWith = (survey_popup_frequency: number | null): IPhaseData => ({
  ...mockPhaseInformationData,
  attributes: {
    ...mockPhaseInformationData.attributes,
    survey_popup_frequency,
  },
});

const frequencyField = () =>
  screen.getByRole('button', { name: /Popup frequency/ });

const pickFrequency = async (label: string) => {
  await userEvent.click(frequencyField());
  await userEvent.click(screen.getByRole('option', { name: label }));
};

describe('PopupCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows 100% when the frequency was never set', () => {
    render(<PopupCard phase={phaseWith(null)} />);

    expect(frequencyField()).toHaveTextContent('100%');
  });

  it('saves the step that is picked', async () => {
    render(<PopupCard phase={phaseWith(100)} />);

    await pickFrequency('50%');

    expect(mockUpdatePhase).toHaveBeenCalledWith(
      { phaseId: mockPhaseInformationData.id, survey_popup_frequency: 50 },
      expect.anything()
    );
    expect(frequencyField()).toHaveTextContent('50%');
  });

  it('saves a moment that is switched off', async () => {
    render(<PopupCard phase={phaseWith(100)} />);
    const afterVote = screen.getByRole('switch', {
      name: 'After a user submits a vote',
    });
    expect(afterVote).toBeChecked();

    await userEvent.click(afterVote);

    expect(mockUpdatePhase).toHaveBeenCalledWith(
      {
        phaseId: mockPhaseInformationData.id,
        survey_popup_after_vote_enabled: false,
      },
      expect.anything()
    );
    expect(afterVote).not.toBeChecked();
  });

  it('says so when a change is saved', async () => {
    mockUpdatePhase.mockImplementationOnce((_variables, options) =>
      options.onSuccess()
    );
    render(<PopupCard phase={phaseWith(100)} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await pickFrequency('50%');

    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('goes back to the stored value and says so when the save fails', async () => {
    mockUpdatePhase.mockImplementationOnce((_variables, options) =>
      options.onError()
    );
    render(<PopupCard phase={phaseWith(100)} />);

    await pickFrequency('50%');

    expect(frequencyField()).toHaveTextContent('100%');
    expect(screen.getByRole('status')).toHaveTextContent(
      'The change could not be saved. Please try again.'
    );
  });

  it('opens the popup as a preview', async () => {
    render(<PopupCard phase={phaseWith(100)} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Preview popup' })
    );

    expect(triggerCommunityMonitorModal).toHaveBeenCalledWith('popup_preview');
  });
});
