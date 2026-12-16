import { defineMessages } from 'react-intl';

export default defineMessages({
  addFromSource: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addFromSource',
    defaultMessage: 'Add from another source',
  },
  addFromChannelDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addFromChannelDescription',
    defaultMessage:
      'Paste a message you received, or load a transcript from a text file. AI reads it before you review it.',
  },
  receivedBy: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.receivedBy',
    defaultMessage: 'Received by',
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
  transcript: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.transcript',
    defaultMessage: 'Transcript',
  },
  transcriptHint: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.transcriptHint',
    defaultMessage:
      'Paste the written transcript of the call or voicemail, or load it from a text file. Recordings can’t be uploaded.',
  },
  textFileHint: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.textFileHint',
    defaultMessage: 'Text files (.txt) only.',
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
  noContributions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.noContributions',
    defaultMessage: 'AI found no contributions in this message.',
  },
  noAnswersYet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.noAnswersYet',
    defaultMessage: 'Fill in at least one answer first.',
  },
  rejectFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.rejectFailed',
    defaultMessage: 'This could not be rejected. Try again.',
  },
  toReview: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.toReview',
    defaultMessage: 'To review',
  },
  left: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.left',
    defaultMessage: '{count} left',
  },
  backToList: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.backToList',
    defaultMessage: 'Back to the list',
  },
  messagesToReview: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.messagesToReview',
    defaultMessage: 'Messages to review',
  },
  allCaughtUpDescription3: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.allCaughtUpDescription3',
    defaultMessage:
      'Messages you add from email, WhatsApp, voicemail and other sources wait here until you add or discard what AI found in them.',
  },
  summaryMatched: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryMatched',
    defaultMessage: 'Matched to the form',
  },
  summaryIdeas: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryIdeas',
    defaultMessage:
      '{count, plural, =0 {AI found nothing} one {AI proposes # idea} other {AI proposes # ideas}}',
  },
  summaryResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryResponses',
    defaultMessage:
      '{count, plural, =0 {AI found nothing} one {AI proposes # response} other {AI proposes # responses}}',
  },
  summaryReading: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryReading',
    defaultMessage: 'AI is reading it',
  },
  summaryFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryFailed',
    defaultMessage: 'AI could not read it',
  },
  summaryAdded: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryAdded',
    defaultMessage: 'Added',
  },
  summaryDiscarded: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.summaryDiscarded',
    defaultMessage: 'Discarded',
  },
  foundIdeas: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.foundIdeas',
    defaultMessage:
      'The AI found {count, plural, one {# idea} other {# ideas}} in this {channel, select, email {email} audio {recording} paper {form} other {message}}',
  },
  foundResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.foundResponses',
    defaultMessage:
      'The AI found {count, plural, one {# response} other {# responses}} in this {channel, select, email {email} audio {recording} paper {form} other {message}}',
  },
  titleLabel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.titleLabel',
    defaultMessage: 'Title',
  },
  descriptionLabel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.descriptionLabel',
    defaultMessage: 'Description',
  },
  answerLabel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.answerLabel',
    defaultMessage: 'Answer',
  },
  discard: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.discard',
    defaultMessage: 'Discard',
  },
  addIdea: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addIdea',
    defaultMessage: 'Add idea',
  },
  addResponse: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addResponse',
    defaultMessage: 'Add response',
  },
  addedToList: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.addedToList',
    defaultMessage: 'Added to the list',
  },
  discarded: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.discarded',
    defaultMessage: 'Discarded',
  },
  fillInText: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.fillInText',
    defaultMessage: 'Fill in the text first.',
  },
  fillInTitleAndText: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.fillInTitleAndText',
    defaultMessage: 'Fill in the title and the description first.',
  },
  footnoteIdeas2: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.footnoteIdeas2',
    defaultMessage:
      'Highlighted: where each idea comes from. Posted as Anonymous, the address is never shown.',
  },
  footnoteResponses2: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.footnoteResponses2',
    defaultMessage:
      'Highlighted: where each response comes from. Posted as Anonymous, the address is never shown.',
  },
  footnoteAnswers: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.footnoteAnswers',
    defaultMessage:
      'Highlighted: where the answers come from. Posted as Anonymous, the sender is never shown.',
  },
  discardMessage: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.discardMessage',
    defaultMessage: 'Discard message',
  },
  messageWiped: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.messageWiped',
    defaultMessage:
      'The message was deleted once everything in it was added or discarded.',
  },
  decideFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ReviewQueue.decideFailed',
    defaultMessage: 'This could not be saved. Check it and try again.',
  },
});
