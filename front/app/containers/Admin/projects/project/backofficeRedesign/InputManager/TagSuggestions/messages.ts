import { defineMessages } from 'react-intl';

export default defineMessages({
  suggestTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.suggestTags',
    defaultMessage: 'Suggest tags with AI',
  },
  title: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.title',
    defaultMessage: 'Suggest tags',
  },
  intro: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.intro',
    defaultMessage:
      'AI reads the {countLabel} in your list and suggests which project tags fit each one. Nothing is tagged until you apply the suggestions.',
  },
  introNewTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.introNewTags',
    defaultMessage:
      'It also proposes new tags for themes your tags do not cover yet.',
  },
  start: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.start',
    defaultMessage: 'Suggest tags',
  },
  startFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.startFailed',
    defaultMessage: 'The suggestions could not be started. Try again.',
  },
  running: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.running',
    defaultMessage: 'Reading the {countLabel}. This can take a minute.',
  },
  failed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.failed',
    defaultMessage: 'Something went wrong while making the suggestions.',
  },
  tryAgain: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.tryAgain',
    defaultMessage: 'Try again',
  },
  noSuggestions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.noSuggestions',
    defaultMessage: 'AI found no tags to suggest for this list.',
  },
  capped: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.capped',
    defaultMessage: 'Based on the most recent {countLabel}.',
  },
  existingTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.existingTags',
    defaultMessage: 'Your tags',
  },
  newTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.newTags',
    defaultMessage: 'New tags',
  },
  newTagsInternal: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.newTagsInternal',
    defaultMessage:
      'New tags are created as internal: only managers see them. You can make a tag public in the tag settings.',
  },
  keepTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.keepTag',
    defaultMessage: 'Keep {tag} for all its suggestions',
  },
  untitled: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.untitled',
    defaultMessage: 'No answer to show',
  },
  apply: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.apply',
    defaultMessage:
      '{count, plural, one {Apply # suggestion} other {Apply # suggestions}}',
  },
  applyFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.applyFailed',
    defaultMessage: 'The tags could not be applied. Try again.',
  },
  cancel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.cancel',
    defaultMessage: 'Cancel',
  },
  close: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.close',
    defaultMessage: 'Close',
  },
  noTagsYet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.TagSuggestions.noTagsYet',
    defaultMessage: 'Add project tags first, so AI has tags to suggest.',
  },
});
