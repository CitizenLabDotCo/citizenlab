import { IconName } from 'design-system/Icon';

import { IdeaChannel, ideaChannels } from 'api/ideas/types';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

export const isChannel = (value: unknown): value is IdeaChannel =>
  ideaChannels.some((channel) => channel === value);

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
