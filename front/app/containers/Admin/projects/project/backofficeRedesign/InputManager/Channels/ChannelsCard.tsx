import React from 'react';

import Badge from 'design-system/Badge';
import Disclosure from 'design-system/Disclosure';
import { PopoverSwitchRow } from 'design-system/SwitchRow';

import { IPhaseData, PhaseChannel, phaseChannels } from 'api/phases/types';
import useUpdatePhase from 'api/phases/useUpdatePhase';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import { CHANNEL_ICONS, CHANNEL_LABELS, isChannelOn } from '../channels';

import messages from './messages';

const SETUP_LINES: Record<PhaseChannel, MessageDescriptor> = {
  paper: messages.paperSetup,
  spreadsheet: messages.spreadsheetSetup,
  email: messages.emailSetup,
  whatsapp: messages.whatsappSetup,
  audio: messages.audioSetup,
  sms: messages.smsSetup,
};

interface Props {
  phase: IPhaseData;
}

/**
 * The channels a phase takes inputs from. Turning one off hides its import
 * or To review options; the inputs that came in through it stay.
 */
const ChannelsCard = ({ phase }: Props) => {
  const { formatMessage } = useIntl();
  const { mutate: updatePhase, variables, isPending } = useUpdatePhase();
  // The switch moves at once; the saved setting takes over once it is back.
  const channels =
    (isPending ? variables.channels : undefined) ??
    phaseChannels.filter((channel) => isChannelOn(phase, channel));

  const toggle = (channel: PhaseChannel, isOn: boolean) =>
    updatePhase({
      phaseId: phase.id,
      channels: phaseChannels.filter((option) =>
        option === channel ? isOn : channels.includes(option)
      ),
    });

  return (
    <Disclosure
      title={formatMessage(messages.title3)}
      summary={
        <Badge>
          {formatMessage(messages.summary, {
            first: formatMessage(CHANNEL_LABELS.online),
            others: channels.length,
          })}
        </Badge>
      }
      keepSummary
    >
      <PopoverSwitchRow
        isSelected
        icon={CHANNEL_ICONS.online}
        tone="selection"
        description={formatMessage(messages.onlineSetup)}
        disabledReason={formatMessage(messages.onlineAlwaysOn)}
      >
        {formatMessage(CHANNEL_LABELS.online)}
      </PopoverSwitchRow>
      {phaseChannels.map((channel) => (
        <PopoverSwitchRow
          key={channel}
          icon={CHANNEL_ICONS[channel]}
          tone="selection"
          isSelected={channels.includes(channel)}
          onChange={(isOn) => toggle(channel, isOn)}
          description={formatMessage(SETUP_LINES[channel])}
        >
          {formatMessage(CHANNEL_LABELS[channel])}
        </PopoverSwitchRow>
      ))}
    </Disclosure>
  );
};

export default ChannelsCard;
