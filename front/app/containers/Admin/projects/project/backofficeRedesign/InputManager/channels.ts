import { IconName } from 'design-system/Icon';

import { IdeaChannel, ideaChannels } from 'api/ideas/types';
import { ManualChannel, manualChannels } from 'api/manual_responses/types';
import { IPhaseData, PhaseChannel, phaseChannels } from 'api/phases/types';

import { isPDFUploadSupported } from 'containers/Admin/projects/project/inputImporter/ReviewSection/utils';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

export const isChannel = (value: unknown): value is IdeaChannel =>
  ideaChannels.some((channel) => channel === value);

const isPhaseChannel = (channel: IdeaChannel): channel is PhaseChannel =>
  phaseChannels.some((phaseChannel) => phaseChannel === channel);

// Online and phone are always on. Without the setting (it is only sent to
// moderators), every channel counts as on.
export const isChannelOn = (phase: IPhaseData, channel: IdeaChannel) =>
  !isPhaseChannel(channel) ||
  (phase.attributes.channels ?? phaseChannels).includes(channel);

/** The channels a manager can add a message or response from in this phase. */
export const manualChannelsOn = (phase: IPhaseData): ManualChannel[] =>
  manualChannels.filter((channel) => isChannelOn(phase, channel));

/** What can be imported into the phase: scanned paper forms, a spreadsheet. */
export const offlineImports = (phase: IPhaseData) => ({
  scans:
    isPDFUploadSupported(phase.attributes.participation_method) &&
    isChannelOn(phase, 'paper'),
  spreadsheet: isChannelOn(phase, 'spreadsheet'),
});

export const hasOfflineImport = (phase: IPhaseData) => {
  const { scans, spreadsheet } = offlineImports(phase);
  return scans || spreadsheet;
};

export const CHANNEL_LABELS: Record<IdeaChannel, MessageDescriptor> = {
  online: messages.channelOnline,
  paper: messages.channelPaper,
  spreadsheet: messages.channelSpreadsheet,
  email: messages.channelEmail,
  whatsapp: messages.channelWhatsapp,
  sms: messages.channelSms,
  audio: messages.channelAudio,
  phone: messages.channelPhone,
};

// The design system has no globe, phone or microphone icon yet, so those
// channels show their label alone.
export const CHANNEL_ICONS: Partial<Record<IdeaChannel, IconName>> = {
  paper: 'file-16',
  spreadsheet: 'file-chart-column-16',
  email: 'nav-messaging-16',
  whatsapp: 'message-square-16',
  sms: 'message-square-16',
};
