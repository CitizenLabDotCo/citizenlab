import { defineMessages } from 'react-intl';

export default defineMessages({
  tagsIntro: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputTags.tagsIntro2',
    defaultMessage: `{inputTerm, select,
      idea {Create and manage the tags that participants can use to categorize their ideas in this project.}
      option {Create and manage the tags that participants can use to categorize their options in this project.}
      project {Create and manage the tags that participants can use to categorize their projects in this project.}
      question {Create and manage the tags that participants can use to categorize their questions in this project.}
      issue {Create and manage the tags that participants can use to categorize their issues in this project.}
      contribution {Create and manage the tags that participants can use to categorize their contributions in this project.}
      proposal {Create and manage the tags that participants can use to categorize their proposals in this project.}
      initiative {Create and manage the tags that participants can use to categorize their initiatives in this project.}
      petition {Create and manage the tags that participants can use to categorize their petitions in this project.}
      comment {Create and manage the tags that participants can use to categorize their comments in this project.}
      response {Create and manage the tags that participants can use to categorize their responses in this project.}
      suggestion {Create and manage the tags that participants can use to categorize their suggestions in this project.}
      topic {Create and manage the tags that participants can use to categorize their topics in this project.}
      post {Create and manage the tags that participants can use to categorize their posts in this project.}
      story {Create and manage the tags that participants can use to categorize their stories in this project.}
      observation {Create and manage the tags that participants can use to categorize their observations in this project.}
      other {Create and manage the tags that participants can use to categorize their inputs in this project.}
    }`,
  },
  tagsTitle: {
    id: 'app.containers.Admin.projects.project.phaseInputTagsTitle3',
    defaultMessage: `{inputTerm, select,
      idea {Idea tags}
      option {Option tags}
      project {Project tags}
      question {Question tags}
      issue {Issue tags}
      contribution {Contribution tags}
      proposal {Proposal tags}
      initiative {Initiative tags}
      petition {Petition tags}
      comment {Comment tags}
      response {Response tags}
      suggestion {Suggestion tags}
      topic {Topic tags}
      post {Post tags}
      story {Story tags}
      observation {Observation tags}
      other {Input tags}
    }`,
  },
  tagCount: {
    id: 'app.containers.Admin.projects.project.inputTagCount',
    defaultMessage: '{count, plural, one {# tag} other {# tags}}',
  },
  sharedTags: {
    id: 'app.containers.Admin.projects.project.sharedInputTags',
    defaultMessage:
      'Shared with “{methods}”. Changes apply to {count, plural, one {both methods} other {all these methods}}.',
  },
  saveFailed: {
    id: 'app.containers.Admin.projects.project.inputTagsSaveFailed',
    defaultMessage: 'The tags could not be saved. Please try again.',
  },
  surveyTagsIntro: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputTags.surveyTagsIntro',
    defaultMessage:
      'Create and manage the tags that managers use to sort the responses in this project. Respondents never see them.',
  },
  back: {
    id: 'app.containers.Admin.projects.project.backFromInputTags',
    defaultMessage: 'Back to phase setup',
  },
});
