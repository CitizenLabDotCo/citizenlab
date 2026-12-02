import { defineMessages } from 'react-intl';

export default defineMessages({
  needsReview: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.needsReview',
    defaultMessage: 'Needs review',
  },
  listTab: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.listTab',
    defaultMessage: 'List',
  },
  intro: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.intro',
    defaultMessage:
      'These came in outside the online form. AI read each one first. Check what it found, then approve it to count it, or reject it.',
  },
  introSurvey: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.introSurvey',
    defaultMessage:
      'These came in outside the online survey. AI matched them to the survey questions. Check the answers, then approve them to count them in the results.',
  },
  allCaughtUpDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.allCaughtUpDescription',
    defaultMessage:
      'Messages you add from email, WhatsApp, voicemail and other channels wait here until you approve or reject them.',
  },
  addFromChannel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addFromChannel',
    defaultMessage: 'Add from another channel',
  },
  addFromChannelDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addFromChannelDescription',
    defaultMessage:
      'Paste a message you received, or load a transcript from a text file. AI reads it before you review it.',
  },
  channel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.channel',
    defaultMessage: 'Channel',
  },
  kind: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.kind',
    defaultMessage: 'What is it?',
  },
  kindStructured: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.kindStructured',
    defaultMessage: "One person's message",
  },
  kindGroupChat: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.kindGroupChat',
    defaultMessage: 'A group chat with several people',
  },
  fromLabel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.fromLabel',
    defaultMessage: 'From (optional)',
  },
  fromLabelHint: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.fromLabelHint',
    defaultMessage:
      'For example "Voicemail, 0:48". Phone numbers and email addresses are partly hidden.',
  },
  message: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.message',
    defaultMessage: 'Message',
  },
  loadTextFile: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.loadTextFile',
    defaultMessage: 'Load a text file',
  },
  addToQueue: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addToQueue',
    defaultMessage: 'Add to the queue',
  },
  cancel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.cancel',
    defaultMessage: 'Cancel',
  },
  addFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addFailed',
    defaultMessage:
      'The message could not be added. Check that it is not empty and try again.',
  },
  reading: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reading',
    defaultMessage: 'AI is reading this message…',
  },
  readFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.readFailed',
    defaultMessage: 'AI could not read this message.',
  },
  readAgain: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.readAgain',
    defaultMessage: 'Try again',
  },
  matchedToSurvey: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.matchedToSurvey',
    defaultMessage: 'Matched to the survey',
  },
  answersToCheck: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.answersToCheck',
    defaultMessage:
      '{count, plural, one {# answer AI was unsure about} other {# answers AI was unsure about}}',
  },
  allConfident: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.allConfident',
    defaultMessage: 'AI is confident about every answer',
  },
  confidenceHigh: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.confidenceHigh',
    defaultMessage: 'AI confidence: high',
  },
  confidenceMedium: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.confidenceMedium',
    defaultMessage: 'AI confidence: medium',
  },
  confidenceLow: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.confidenceLow',
    defaultMessage: 'AI confidence: low',
  },
  confidenceNone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.confidenceNone',
    defaultMessage: 'AI found no answer',
  },
  foundContributions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.foundContributions',
    defaultMessage:
      '{count, plural, one {AI found # contribution} other {AI found # contributions}}',
  },
  noContributions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.noContributions',
    defaultMessage: 'AI found no contributions in this message.',
  },
  contributionFrom: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.contributionFrom',
    defaultMessage: 'From {author}',
  },
  contributionsBecomeResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.contributionsBecomeResponses',
    defaultMessage:
      'Each one you keep becomes a response with only the open question answered.',
  },
  contributionsBecomeIdeas: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.contributionsBecomeIdeas',
    defaultMessage: 'Each one you keep becomes an input in this phase.',
  },
  approve: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.approve',
    defaultMessage: 'Approve',
  },
  addSelected: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addSelected',
    defaultMessage: 'Add selected',
  },
  reject: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reject',
    defaultMessage: 'Reject',
  },
  rejectWhy: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.rejectWhy',
    defaultMessage: 'Why reject it?',
  },
  rejectNote: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.rejectNote',
    defaultMessage: 'Note (optional)',
  },
  confirmReject: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.confirmReject',
    defaultMessage: 'Reject message',
  },
  reasonSpam: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reasonSpam',
    defaultMessage: 'Spam or abuse',
  },
  reasonDuplicate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reasonDuplicate',
    defaultMessage: 'Duplicate',
  },
  reasonOffTopic: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reasonOffTopic',
    defaultMessage: 'Not about this project',
  },
  reasonUnclear: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reasonUnclear',
    defaultMessage: "Can't make sense of it",
  },
  reasonOther: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.reasonOther',
    defaultMessage: 'Other',
  },
  noAnswersYet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.noAnswersYet',
    defaultMessage: 'Fill in at least one answer first.',
  },
  noContributionsChosen: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.noContributionsChosen',
    defaultMessage: 'Pick at least one contribution first.',
  },
  approveFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.approveFailed',
    defaultMessage:
      'This could not be approved. Check the answers and try again.',
  },
  rejectFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.rejectFailed',
    defaultMessage: 'This could not be rejected. Try again.',
  },
  rejected: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.rejected',
    defaultMessage: 'Rejected ({count})',
  },
  rejectedTextWiped: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.rejectedTextWiped',
    defaultMessage: 'The message was deleted when it was rejected.',
  },
});
