import React from 'react';

import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ChannelsCard from './ChannelsCard';

const mockUpdatePhase = jest.fn();

jest.mock('api/phases/useUpdatePhase', () => () => ({
  mutate: mockUpdatePhase,
  isPending: false,
}));

const phaseWith = (channels: IPhaseData['attributes']['channels']) => ({
  ...phasesData[0],
  attributes: { ...phasesData[0].attributes, channels },
});

const openCard = () =>
  userEvent.click(screen.getByRole('button', { name: /Channels/ }));

describe('ChannelsCard', () => {
  beforeEach(() => mockUpdatePhase.mockClear());

  it('sums up the channels that are on, online first', () => {
    render(<ChannelsCard phase={phaseWith(['paper', 'email'])} />);

    expect(screen.getByText('Online +2')).toBeInTheDocument();
  });

  it('keeps online on', async () => {
    render(<ChannelsCard phase={phaseWith([])} />);
    await openCard();

    const online = screen.getByRole('switch', { name: /Online/ });
    expect(online).toBeChecked();
    await userEvent.click(online);

    expect(online).toBeChecked();
    expect(mockUpdatePhase).not.toHaveBeenCalled();
  });

  it('turns a channel on and off, keeping the others', async () => {
    render(<ChannelsCard phase={phaseWith(['paper', 'email'])} />);
    await openCard();

    expect(screen.getByRole('switch', { name: /WhatsApp/ })).not.toBeChecked();
    await userEvent.click(screen.getByRole('switch', { name: /WhatsApp/ }));
    expect(mockUpdatePhase).toHaveBeenLastCalledWith({
      phaseId: phasesData[0].id,
      channels: ['paper', 'email', 'whatsapp'],
    });

    await userEvent.click(screen.getByRole('switch', { name: /Paper form/ }));
    expect(mockUpdatePhase).toHaveBeenLastCalledWith({
      phaseId: phasesData[0].id,
      channels: ['email'],
    });
  });
});
