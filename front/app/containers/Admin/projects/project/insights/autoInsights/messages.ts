import { defineMessages } from 'react-intl';

export default defineMessages({
  autoInsights: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.autoInsights',
    defaultMessage: 'Auto-insights',
  },
  findingsCount: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.findingsCount',
    defaultMessage: '{count, plural, one {# finding} other {# findings}}',
  },
  seeAll: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.seeAll',
    defaultMessage: 'See all {count}',
  },
  viewAllInsights: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.viewAllInsights',
    defaultMessage: 'View all insights',
  },
  viewAutoInsights: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.viewAutoInsights',
    defaultMessage: 'View auto-insights',
  },
  notInPlan: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.notInPlan',
    defaultMessage:
      'This feature is not included in your current plan. Talk to your Government Success Manager or admin to unlock it.',
  },
  fewParticipants: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.fewParticipants',
    defaultMessage:
      'Auto-insights are not available for projects with less than 30 participants.',
  },
  summarizeInChat: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.summarizeInChat',
    defaultMessage: 'Summarize in the chat',
  },
  // The question the chat is asked; `finding` is the sentence of the finding.
  summarizeQuestion: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.summarizeQuestion',
    defaultMessage: 'Summarize the {countLabel} behind "{finding}"',
  },
  basis: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.basis',
    defaultMessage: `Based on {unit, select,
      likes {{count, plural, one {# like} other {# likes}}}
      dislikes {{count, plural, one {# dislike} other {# dislikes}}}
      participants {{count, plural, one {# participant} other {# participants}}}
      other {{countLabel}}
    }`,
  },
  // `terms` is the plural noun of the inputs, capitalized ("Ideas"). The
  // percent has no sign: `direction` says more or less.
  finding: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.finding',
    defaultMessage: `{unit, select,
      likes {{terms} about {tag} get {percent}% {direction, select, more {more} other {fewer}} likes from people who answered {answer} to {question} than average.}
      dislikes {{terms} about {tag} get {percent}% {direction, select, more {more} other {fewer}} dislikes from people who answered {answer} to {question} than average.}
      participants {{terms} about {tag} draw {percent}% {direction, select, more {more} other {fewer}} participants from people who answered {answer} to {question} than average.}
      other {{terms} about {tag} come {percent}% {direction, select, more {more} other {less}} often from people who answered {answer} to {question} than average.}
    }`,
  },
  compareTitle: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.compareTitle',
    defaultMessage: 'Compare who took part',
  },
  back: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.back',
    defaultMessage: 'Back to Insights',
  },
  compare: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.compare',
    defaultMessage: 'Compare',
  },
  autoTags: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.autoTags',
    defaultMessage: 'Auto tags',
  },
  by: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.by',
    defaultMessage: 'by',
  },
  counting: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.counting',
    defaultMessage: 'counting',
  },
  likes: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.likes',
    defaultMessage: 'Likes',
  },
  dislikes: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.dislikes',
    defaultMessage: 'Dislikes',
  },
  participants: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.participants',
    defaultMessage: 'Participants',
  },
  // `noun` is the plural noun of the inputs ("ideas").
  legend: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.legend',
    defaultMessage:
      'Blue: a group posts or likes this topic clearly more than average. Red: clearly less. Click a cell to summarize its {noun} in the chat.',
  },
  pluralTerm: {
    id: 'app.containers.Admin.projects.project.insights.autoInsights.pluralTerm',
    defaultMessage:
      '{term, select, idea {ideas} option {options} project {projects} question {questions} issue {issues} contribution {contributions} proposal {proposals} initiative {initiatives} petition {petitions} comment {comments} response {responses} suggestion {suggestions} topic {topics} post {posts} story {stories} observation {observations} other {inputs}}',
  },
});
