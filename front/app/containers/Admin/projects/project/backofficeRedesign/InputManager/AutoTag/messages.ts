import { defineMessages } from 'react-intl';

export default defineMessages({
  autoTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.autoTag',
    defaultMessage: 'Auto-tag',
  },
  autoTagsCount: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.autoTagsCount',
    defaultMessage: '{count, plural, one {# auto tag} other {# auto tags}}',
  },
  lastRunFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.lastRunFailed',
    defaultMessage: 'Last run failed',
  },
  progress: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.progress',
    defaultMessage: '{method} · Tagging {count}…',
  },
  modalDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.modalDescription',
    defaultMessage:
      'Auto-tags are automatically derived by the computer. You can change or remove them at all times. Residents never see them.',
  },
  whatToTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.whatToTag',
    defaultMessage: 'What do you want to tag?',
  },
  allInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.allInputs',
    defaultMessage: 'All ({count})',
  },
  filteredInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.filteredInputs',
    defaultMessage: 'Active filters ({count})',
  },
  noActiveFilters: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.noActiveFilters',
    defaultMessage: 'No active filters',
  },
  howToTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.howToTag',
    defaultMessage: 'How do you want to tag?',
  },
  recommended: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.recommended',
    defaultMessage: 'Recommended',
  },
  nlpTopicTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.nlpTopicTitle',
    defaultMessage: 'Tags: Fully automated',
  },
  nlpTopicDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.nlpTopicDescription',
    defaultMessage:
      'The computer automatically detects tags and assigns them to your inputs.',
  },
  labelTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.labelTitle',
    defaultMessage: 'Tags: By label',
  },
  labelDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.labelDescription',
    defaultMessage: 'You pick the tags, the computer assigns the inputs',
  },
  exampleTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.exampleTitle',
    defaultMessage: 'Tags: By example',
  },
  exampleDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.exampleDescription',
    defaultMessage:
      'You pick the tags and tag a few inputs yourself as examples, the computer assigns the rest',
  },
  platformTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.platformTitle',
    defaultMessage: 'Tags: Platform tags',
  },
  platformDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.platformDescription',
    defaultMessage:
      'Assign the existing platform tags that the author picked when posting',
  },
  platformTagsAlreadyApplied: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.platformTagsAlreadyApplied',
    defaultMessage:
      'The tags authors pick when posting already show on their inputs.',
  },
  sentimentTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.sentimentTitle',
    defaultMessage: 'Sentiment',
  },
  sentimentDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.sentimentDescription',
    defaultMessage:
      'Assign a positive or negative sentiment to each input, derived from the text',
  },
  controversialTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.controversialTitle',
    defaultMessage: 'Controversial',
  },
  controversialDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.controversialDescription',
    defaultMessage: 'Detect inputs with a significant dislikes/likes ratio',
  },
  languageTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.languageTitle',
    defaultMessage: 'Language',
  },
  languageDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.languageDescription',
    defaultMessage: 'Detect the language of each input',
  },
  tagsToAssign: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.tagsToAssign',
    defaultMessage: 'Tags to assign',
  },
  addTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.addTag',
    defaultMessage: 'Add tag',
  },
  examplesHint: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.examplesHint',
    defaultMessage:
      'Each tag needs inputs you tagged yourself, which the computer learns from.',
  },
  publicTagsHint: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.publicTagsHint',
    defaultMessage:
      'A tag residents can see gets an internal copy, which holds its auto tags.',
  },
  launch: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.launch',
    defaultMessage: 'Launch',
  },
  cancel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.cancel',
    defaultMessage: 'Cancel',
  },
  alreadyRunning: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.alreadyRunning',
    defaultMessage: 'Auto-tagging is already running. Wait until it is done.',
  },
  noExamples: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.noExamples',
    defaultMessage:
      'Tag a few inputs yourself with each picked tag first, as examples.',
  },
  noInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.noInputs',
    defaultMessage: 'There are no inputs to tag.',
  },
  noAnalysis: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.noAnalysis',
    defaultMessage: 'The form has no question the computer can read.',
  },
  launchFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.launchFailed',
    defaultMessage: 'Auto-tagging could not start. Try again.',
  },
  autoTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.autoTags',
    defaultMessage: 'Auto tags',
  },
  autoTagLocked: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AutoTag.autoTagLocked',
    defaultMessage:
      'Auto-tag is not in your plan. Ask your Government Success Manager to add it.',
  },
});
