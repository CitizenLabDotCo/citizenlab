import { IdeaAnswers } from 'api/idea_answers/types';
import { IdeaChannel } from 'api/ideas/types';

// Online responses come in through the survey, and spreadsheets through the importer.
export type ManualChannel = Exclude<IdeaChannel, 'online' | 'spreadsheet'>;

export const manualChannels: ManualChannel[] = [
  'paper',
  'phone',
  'email',
  'whatsapp',
  'sms',
  'audio',
];

export interface IManualResponseAdd {
  phaseId: string;
  channel: ManualChannel;
  answers: IdeaAnswers;
}
