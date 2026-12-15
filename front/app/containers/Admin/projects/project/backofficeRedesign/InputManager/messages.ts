import { defineMessages } from 'react-intl';

export default defineMessages({
  contentWarnings: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.contentWarnings',
    defaultMessage: 'Content warnings',
  },
  inputDisplay: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.inputDisplay',
    defaultMessage: 'Input view',
  },
  listDisplay: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.listDisplay',
    defaultMessage: 'List',
  },
  mapDisplay: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.mapDisplay',
    defaultMessage: 'Map',
  },
  removeOne: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.removeOne',
    defaultMessage: 'Remove one',
  },
  addOne: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.addOne',
    defaultMessage: 'Add one',
  },

  importOptions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.importOptions',
    defaultMessage: 'Import options',
  },

  totalVotesColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.totalVotesColumn',
    defaultMessage: 'Votes',
  },
  onlineColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.onlineColumn',
    defaultMessage: 'Online',
  },
  offlineColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.offlineColumn',
    defaultMessage: 'Offline',
  },

  offlineVotesHelp: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.offlineVotesHelp',
    defaultMessage: 'Add votes collected on paper or in person.',
  },
  offlineParticipants: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.offlineParticipants',
    defaultMessage: 'Offline participants',
  },
  offlineVotesSaveError: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.offlineVotesSaveError',
    defaultMessage: 'The offline votes could not be saved. Please try again.',
  },
  saveOfflineVotes: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.saveOfflineVotes',
    defaultMessage: 'Save offline votes',
  },

  addOfflineVotes: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.addOfflineVotes',
    defaultMessage: 'Add offline votes',
  },
  addOfflinePicks: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.addOfflinePicks',
    defaultMessage: 'Add offline picks',
  },
  exportParticipationData: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.exportParticipationData',
    defaultMessage: 'Export participation data.',
  },
  proposalVotes: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.proposalVotes',
    defaultMessage: 'Votes',
  },
  timeLeft: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.timeLeft',
    defaultMessage: 'Time left',
  },
  closed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.closed',
    defaultMessage: 'Closed',
  },
  daysLeft: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.daysLeft',
    defaultMessage: '{days, plural, one {# day left} other {# days left}}',
  },

  statusColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.statusColumn',
    defaultMessage: 'Status',
  },
  tagsColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.tagsColumn',
    defaultMessage: 'Tags',
  },
  publishedColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.publishedColumn',
    defaultMessage: 'Published',
  },
  repliedMark: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.repliedMark',
    defaultMessage: 'Replied',
  },
  orderByTerm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.orderByTerm',
    defaultMessage: `{inputTerm, select,
      idea {Order by idea}
      option {Order by option}
      project {Order by project}
      question {Order by question}
      issue {Order by issue}
      contribution {Order by contribution}
      proposal {Order by proposal}
      initiative {Order by initiative}
      petition {Order by petition}
      comment {Order by comment}
      response {Order by response}
      suggestion {Order by suggestion}
      topic {Order by topic}
      post {Order by post}
      story {Order by story}
      observation {Order by observation}
      other {Order by input}
    }`,
  },
  orderByColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.orderByColumn',
    defaultMessage: 'Order by {column}',
  },
  addColumns: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.addColumns',
    defaultMessage: 'Add columns',
  },
  noTermsTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noTermsTitle3',
    defaultMessage: `{inputTerm, select,
      idea {Ideas will appear here}
      option {Options will appear here}
      project {Projects will appear here}
      question {Questions will appear here}
      issue {Issues will appear here}
      contribution {Contributions will appear here}
      proposal {Proposals will appear here}
      initiative {Initiatives will appear here}
      petition {Petitions will appear here}
      comment {Comments will appear here}
      response {Responses will appear here}
      suggestion {Suggestions will appear here}
      topic {Topics will appear here}
      post {Posts will appear here}
      story {Stories will appear here}
      observation {Observations will appear here}
      other {Inputs will appear here}
    }`,
  },
  selectTerm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.selectTerm3',
    defaultMessage: `{inputTerm, select,
      idea {Select this idea}
      option {Select this option}
      project {Select this project}
      question {Select this question}
      issue {Select this issue}
      contribution {Select this contribution}
      proposal {Select this proposal}
      initiative {Select this initiative}
      petition {Select this petition}
      comment {Select this comment}
      response {Select this response}
      suggestion {Select this suggestion}
      topic {Select this topic}
      post {Select this post}
      story {Select this story}
      observation {Select this observation}
      other {Select this input}
    }`,
  },
  unassigned: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.unassigned',
    defaultMessage: 'Unassigned',
  },

  searchTerms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.searchTerms3',
    defaultMessage: `{inputTerm, select,
      idea {Search ideas}
      option {Search options}
      project {Search projects}
      question {Search questions}
      issue {Search issues}
      contribution {Search contributions}
      proposal {Search proposals}
      initiative {Search initiatives}
      petition {Search petitions}
      comment {Search comments}
      response {Search responses}
      suggestion {Search suggestions}
      topic {Search topics}
      post {Search posts}
      story {Search stories}
      observation {Search observations}
      other {Search inputs}
    }`,
  },
  filter: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filter',
    defaultMessage: 'Filter',
  },
  filterSource: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterSource',
    defaultMessage: 'Source',
  },
  filterStatus: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterStatus',
    defaultMessage: 'Status',
  },
  filterAssignee: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterAssignee',
    defaultMessage: 'Assignee',
  },
  filterTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterTags',
    defaultMessage: 'Tags',
  },
  filterReply: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterReply',
    defaultMessage: 'Reply',
  },
  filterPhase: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterPhase',
    defaultMessage: 'Phase',
  },
  filterGender: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterGender',
    defaultMessage: 'Gender',
  },
  filterDomicile: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterDomicile',
    defaultMessage: 'Place of residence',
  },
  filterBirthyear: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterBirthyear',
    defaultMessage: 'Year of birth',
  },
  birthyearFrom: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.birthyearFrom',
    defaultMessage: 'From',
  },
  birthyearTo: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.birthyearTo',
    defaultMessage: 'To',
  },
  anyBirthyear: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.anyBirthyear',
    defaultMessage: 'Any',
  },
  birthyearRange: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.birthyearRange',
    defaultMessage: '{from} to {to}',
  },
  filterInputDate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterInputDate',
    defaultMessage: 'Input date',
  },
  filterReactions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterReactions',
    defaultMessage: 'Number of reactions',
  },
  filterComments: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterComments',
    defaultMessage: 'Number of comments',
  },
  lastSevenDays: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.lastSevenDays',
    defaultMessage: 'Last 7 days',
  },
  lastThirtyDays: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.lastThirtyDays',
    defaultMessage: 'Last 30 days',
  },
  lastThreeMonths: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.lastThreeMonths',
    defaultMessage: 'Last 3 months',
  },
  lastYear: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.lastYear',
    defaultMessage: 'Last year',
  },
  showInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.showInputs',
    defaultMessage: `{inputTerm, select,
      idea {Show ideas}
      option {Show options}
      project {Show projects}
      question {Show questions}
      issue {Show issues}
      contribution {Show contributions}
      proposal {Show proposals}
      initiative {Show initiatives}
      petition {Show petitions}
      comment {Show comments}
      response {Show responses}
      suggestion {Show suggestions}
      topic {Show topics}
      post {Show posts}
      story {Show stories}
      observation {Show observations}
      statement {Show statements}
      other {Show inputs}
    }`,
  },
  countAbove: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.countAbove',
    defaultMessage: 'Above',
  },
  countBelow: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.countBelow',
    defaultMessage: 'Below',
  },
  countNumber: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.countNumber',
    defaultMessage: 'Number',
  },
  aboveCount: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.aboveCount',
    defaultMessage: 'Above {count}',
  },
  belowCount: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.belowCount',
    defaultMessage: 'Below {count}',
  },
  replyAwaiting: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.replyAwaiting',
    defaultMessage: 'Awaiting reply',
  },
  replyReplied: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.replyReplied',
    defaultMessage: 'Replied',
  },
  clearAllFilters: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.clearAllFilters',
    defaultMessage: 'Clear all filters',
  },
  is: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.is',
    defaultMessage: 'is',
  },

  selectAllTerms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.selectAllTerms3',
    defaultMessage: `{inputTerm, select,
      idea {Select all {count, plural, one {# idea} other {# ideas}}}
      option {Select all {count, plural, one {# option} other {# options}}}
      project {Select all {count, plural, one {# project} other {# projects}}}
      question {Select all {count, plural, one {# question} other {# questions}}}
      issue {Select all {count, plural, one {# issue} other {# issues}}}
      contribution {Select all {count, plural, one {# contribution} other {# contributions}}}
      proposal {Select all {count, plural, one {# proposal} other {# proposals}}}
      initiative {Select all {count, plural, one {# initiative} other {# initiatives}}}
      petition {Select all {count, plural, one {# petition} other {# petitions}}}
      comment {Select all {count, plural, one {# comment} other {# comments}}}
      response {Select all {count, plural, one {# response} other {# responses}}}
      suggestion {Select all {count, plural, one {# suggestion} other {# suggestions}}}
      topic {Select all {count, plural, one {# topic} other {# topics}}}
      post {Select all {count, plural, one {# post} other {# posts}}}
      story {Select all {count, plural, one {# story} other {# stories}}}
      observation {Select all {count, plural, one {# observation} other {# observations}}}
      statement {Select all {count, plural, one {# statement} other {# statements}}}
      other {Select all {count, plural, one {# input} other {# inputs}}}
    }`,
  },
  selectingAll: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.selectingAll',
    defaultMessage: 'Selecting all…',
  },
  selectAllFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.selectAllFailed',
    defaultMessage: 'Could not select them all. Please try again.',
  },
  batchUpdateFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchUpdateFailed',
    defaultMessage: 'Could not update {failed} of {total}. Please try again.',
  },
  batchDeleteFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchDeleteFailed',
    defaultMessage: 'Could not delete {failed} of {total}. Please try again.',
  },
  batchUpdating: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchUpdating',
    defaultMessage: `{inputTerm, select,
      idea {Updating {count, plural, one {# idea} other {# ideas}}…}
      option {Updating {count, plural, one {# option} other {# options}}…}
      project {Updating {count, plural, one {# project} other {# projects}}…}
      question {Updating {count, plural, one {# question} other {# questions}}…}
      issue {Updating {count, plural, one {# issue} other {# issues}}…}
      contribution {Updating {count, plural, one {# contribution} other {# contributions}}…}
      proposal {Updating {count, plural, one {# proposal} other {# proposals}}…}
      initiative {Updating {count, plural, one {# initiative} other {# initiatives}}…}
      petition {Updating {count, plural, one {# petition} other {# petitions}}…}
      comment {Updating {count, plural, one {# comment} other {# comments}}…}
      response {Updating {count, plural, one {# response} other {# responses}}…}
      suggestion {Updating {count, plural, one {# suggestion} other {# suggestions}}…}
      topic {Updating {count, plural, one {# topic} other {# topics}}…}
      post {Updating {count, plural, one {# post} other {# posts}}…}
      story {Updating {count, plural, one {# story} other {# stories}}…}
      observation {Updating {count, plural, one {# observation} other {# observations}}…}
      statement {Updating {count, plural, one {# statement} other {# statements}}…}
      other {Updating {count, plural, one {# input} other {# inputs}}…}
    }`,
  },
  batchStatusDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchStatusDone',
    defaultMessage: `{inputTerm, select,
      idea {{count, plural, one {# idea} other {# ideas}} marked as {status}}
      option {{count, plural, one {# option} other {# options}} marked as {status}}
      project {{count, plural, one {# project} other {# projects}} marked as {status}}
      question {{count, plural, one {# question} other {# questions}} marked as {status}}
      issue {{count, plural, one {# issue} other {# issues}} marked as {status}}
      contribution {{count, plural, one {# contribution} other {# contributions}} marked as {status}}
      proposal {{count, plural, one {# proposal} other {# proposals}} marked as {status}}
      initiative {{count, plural, one {# initiative} other {# initiatives}} marked as {status}}
      petition {{count, plural, one {# petition} other {# petitions}} marked as {status}}
      comment {{count, plural, one {# comment} other {# comments}} marked as {status}}
      response {{count, plural, one {# response} other {# responses}} marked as {status}}
      suggestion {{count, plural, one {# suggestion} other {# suggestions}} marked as {status}}
      topic {{count, plural, one {# topic} other {# topics}} marked as {status}}
      post {{count, plural, one {# post} other {# posts}} marked as {status}}
      story {{count, plural, one {# story} other {# stories}} marked as {status}}
      observation {{count, plural, one {# observation} other {# observations}} marked as {status}}
      statement {{count, plural, one {# statement} other {# statements}} marked as {status}}
      other {{count, plural, one {# input} other {# inputs}} marked as {status}}
    }`,
  },
  batchAssigning: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchAssigning',
    defaultMessage: `{inputTerm, select,
      idea {Assigning {count, plural, one {# idea} other {# ideas}}…}
      option {Assigning {count, plural, one {# option} other {# options}}…}
      project {Assigning {count, plural, one {# project} other {# projects}}…}
      question {Assigning {count, plural, one {# question} other {# questions}}…}
      issue {Assigning {count, plural, one {# issue} other {# issues}}…}
      contribution {Assigning {count, plural, one {# contribution} other {# contributions}}…}
      proposal {Assigning {count, plural, one {# proposal} other {# proposals}}…}
      initiative {Assigning {count, plural, one {# initiative} other {# initiatives}}…}
      petition {Assigning {count, plural, one {# petition} other {# petitions}}…}
      comment {Assigning {count, plural, one {# comment} other {# comments}}…}
      response {Assigning {count, plural, one {# response} other {# responses}}…}
      suggestion {Assigning {count, plural, one {# suggestion} other {# suggestions}}…}
      topic {Assigning {count, plural, one {# topic} other {# topics}}…}
      post {Assigning {count, plural, one {# post} other {# posts}}…}
      story {Assigning {count, plural, one {# story} other {# stories}}…}
      observation {Assigning {count, plural, one {# observation} other {# observations}}…}
      statement {Assigning {count, plural, one {# statement} other {# statements}}…}
      other {Assigning {count, plural, one {# input} other {# inputs}}…}
    }`,
  },
  batchAssignedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchAssignedDone',
    defaultMessage: `{inputTerm, select,
      idea {{count, plural, one {# idea} other {# ideas}} assigned to {assignee}}
      option {{count, plural, one {# option} other {# options}} assigned to {assignee}}
      project {{count, plural, one {# project} other {# projects}} assigned to {assignee}}
      question {{count, plural, one {# question} other {# questions}} assigned to {assignee}}
      issue {{count, plural, one {# issue} other {# issues}} assigned to {assignee}}
      contribution {{count, plural, one {# contribution} other {# contributions}} assigned to {assignee}}
      proposal {{count, plural, one {# proposal} other {# proposals}} assigned to {assignee}}
      initiative {{count, plural, one {# initiative} other {# initiatives}} assigned to {assignee}}
      petition {{count, plural, one {# petition} other {# petitions}} assigned to {assignee}}
      comment {{count, plural, one {# comment} other {# comments}} assigned to {assignee}}
      response {{count, plural, one {# response} other {# responses}} assigned to {assignee}}
      suggestion {{count, plural, one {# suggestion} other {# suggestions}} assigned to {assignee}}
      topic {{count, plural, one {# topic} other {# topics}} assigned to {assignee}}
      post {{count, plural, one {# post} other {# posts}} assigned to {assignee}}
      story {{count, plural, one {# story} other {# stories}} assigned to {assignee}}
      observation {{count, plural, one {# observation} other {# observations}} assigned to {assignee}}
      statement {{count, plural, one {# statement} other {# statements}} assigned to {assignee}}
      other {{count, plural, one {# input} other {# inputs}} assigned to {assignee}}
    }`,
  },
  batchAssignedToYouDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchAssignedToYouDone',
    defaultMessage: `{inputTerm, select,
      idea {{count, plural, one {# idea} other {# ideas}} assigned to you}
      option {{count, plural, one {# option} other {# options}} assigned to you}
      project {{count, plural, one {# project} other {# projects}} assigned to you}
      question {{count, plural, one {# question} other {# questions}} assigned to you}
      issue {{count, plural, one {# issue} other {# issues}} assigned to you}
      contribution {{count, plural, one {# contribution} other {# contributions}} assigned to you}
      proposal {{count, plural, one {# proposal} other {# proposals}} assigned to you}
      initiative {{count, plural, one {# initiative} other {# initiatives}} assigned to you}
      petition {{count, plural, one {# petition} other {# petitions}} assigned to you}
      comment {{count, plural, one {# comment} other {# comments}} assigned to you}
      response {{count, plural, one {# response} other {# responses}} assigned to you}
      suggestion {{count, plural, one {# suggestion} other {# suggestions}} assigned to you}
      topic {{count, plural, one {# topic} other {# topics}} assigned to you}
      post {{count, plural, one {# post} other {# posts}} assigned to you}
      story {{count, plural, one {# story} other {# stories}} assigned to you}
      observation {{count, plural, one {# observation} other {# observations}} assigned to you}
      statement {{count, plural, one {# statement} other {# statements}} assigned to you}
      other {{count, plural, one {# input} other {# inputs}} assigned to you}
    }`,
  },
  batchUnassigning: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchUnassigning',
    defaultMessage: `{inputTerm, select,
      idea {Unassigning {count, plural, one {# idea} other {# ideas}}…}
      option {Unassigning {count, plural, one {# option} other {# options}}…}
      project {Unassigning {count, plural, one {# project} other {# projects}}…}
      question {Unassigning {count, plural, one {# question} other {# questions}}…}
      issue {Unassigning {count, plural, one {# issue} other {# issues}}…}
      contribution {Unassigning {count, plural, one {# contribution} other {# contributions}}…}
      proposal {Unassigning {count, plural, one {# proposal} other {# proposals}}…}
      initiative {Unassigning {count, plural, one {# initiative} other {# initiatives}}…}
      petition {Unassigning {count, plural, one {# petition} other {# petitions}}…}
      comment {Unassigning {count, plural, one {# comment} other {# comments}}…}
      response {Unassigning {count, plural, one {# response} other {# responses}}…}
      suggestion {Unassigning {count, plural, one {# suggestion} other {# suggestions}}…}
      topic {Unassigning {count, plural, one {# topic} other {# topics}}…}
      post {Unassigning {count, plural, one {# post} other {# posts}}…}
      story {Unassigning {count, plural, one {# story} other {# stories}}…}
      observation {Unassigning {count, plural, one {# observation} other {# observations}}…}
      statement {Unassigning {count, plural, one {# statement} other {# statements}}…}
      other {Unassigning {count, plural, one {# input} other {# inputs}}…}
    }`,
  },
  batchUnassignedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchUnassignedDone',
    defaultMessage: `{inputTerm, select,
      idea {{count, plural, one {# idea} other {# ideas}} unassigned}
      option {{count, plural, one {# option} other {# options}} unassigned}
      project {{count, plural, one {# project} other {# projects}} unassigned}
      question {{count, plural, one {# question} other {# questions}} unassigned}
      issue {{count, plural, one {# issue} other {# issues}} unassigned}
      contribution {{count, plural, one {# contribution} other {# contributions}} unassigned}
      proposal {{count, plural, one {# proposal} other {# proposals}} unassigned}
      initiative {{count, plural, one {# initiative} other {# initiatives}} unassigned}
      petition {{count, plural, one {# petition} other {# petitions}} unassigned}
      comment {{count, plural, one {# comment} other {# comments}} unassigned}
      response {{count, plural, one {# response} other {# responses}} unassigned}
      suggestion {{count, plural, one {# suggestion} other {# suggestions}} unassigned}
      topic {{count, plural, one {# topic} other {# topics}} unassigned}
      post {{count, plural, one {# post} other {# posts}} unassigned}
      story {{count, plural, one {# story} other {# stories}} unassigned}
      observation {{count, plural, one {# observation} other {# observations}} unassigned}
      statement {{count, plural, one {# statement} other {# statements}} unassigned}
      other {{count, plural, one {# input} other {# inputs}} unassigned}
    }`,
  },
  batchTagAdding: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchTagAdding',
    defaultMessage: 'Adding {tag}…',
  },
  batchTagAddedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchTagAddedDone',
    defaultMessage: `{inputTerm, select,
      idea {{tag} added to {count, plural, one {# idea} other {# ideas}}}
      option {{tag} added to {count, plural, one {# option} other {# options}}}
      project {{tag} added to {count, plural, one {# project} other {# projects}}}
      question {{tag} added to {count, plural, one {# question} other {# questions}}}
      issue {{tag} added to {count, plural, one {# issue} other {# issues}}}
      contribution {{tag} added to {count, plural, one {# contribution} other {# contributions}}}
      proposal {{tag} added to {count, plural, one {# proposal} other {# proposals}}}
      initiative {{tag} added to {count, plural, one {# initiative} other {# initiatives}}}
      petition {{tag} added to {count, plural, one {# petition} other {# petitions}}}
      comment {{tag} added to {count, plural, one {# comment} other {# comments}}}
      response {{tag} added to {count, plural, one {# response} other {# responses}}}
      suggestion {{tag} added to {count, plural, one {# suggestion} other {# suggestions}}}
      topic {{tag} added to {count, plural, one {# topic} other {# topics}}}
      post {{tag} added to {count, plural, one {# post} other {# posts}}}
      story {{tag} added to {count, plural, one {# story} other {# stories}}}
      observation {{tag} added to {count, plural, one {# observation} other {# observations}}}
      statement {{tag} added to {count, plural, one {# statement} other {# statements}}}
      other {{tag} added to {count, plural, one {# input} other {# inputs}}}
    }`,
  },
  batchTagRemoving: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchTagRemoving',
    defaultMessage: 'Removing {tag}…',
  },
  batchTagRemovedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchTagRemovedDone',
    defaultMessage: `{inputTerm, select,
      idea {{tag} removed from {count, plural, one {# idea} other {# ideas}}}
      option {{tag} removed from {count, plural, one {# option} other {# options}}}
      project {{tag} removed from {count, plural, one {# project} other {# projects}}}
      question {{tag} removed from {count, plural, one {# question} other {# questions}}}
      issue {{tag} removed from {count, plural, one {# issue} other {# issues}}}
      contribution {{tag} removed from {count, plural, one {# contribution} other {# contributions}}}
      proposal {{tag} removed from {count, plural, one {# proposal} other {# proposals}}}
      initiative {{tag} removed from {count, plural, one {# initiative} other {# initiatives}}}
      petition {{tag} removed from {count, plural, one {# petition} other {# petitions}}}
      comment {{tag} removed from {count, plural, one {# comment} other {# comments}}}
      response {{tag} removed from {count, plural, one {# response} other {# responses}}}
      suggestion {{tag} removed from {count, plural, one {# suggestion} other {# suggestions}}}
      topic {{tag} removed from {count, plural, one {# topic} other {# topics}}}
      post {{tag} removed from {count, plural, one {# post} other {# posts}}}
      story {{tag} removed from {count, plural, one {# story} other {# stories}}}
      observation {{tag} removed from {count, plural, one {# observation} other {# observations}}}
      statement {{tag} removed from {count, plural, one {# statement} other {# statements}}}
      other {{tag} removed from {count, plural, one {# input} other {# inputs}}}
    }`,
  },
  batchCopying: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchCopying',
    defaultMessage: `{inputTerm, select,
      idea {Copying {count, plural, one {# idea} other {# ideas}}…}
      option {Copying {count, plural, one {# option} other {# options}}…}
      project {Copying {count, plural, one {# project} other {# projects}}…}
      question {Copying {count, plural, one {# question} other {# questions}}…}
      issue {Copying {count, plural, one {# issue} other {# issues}}…}
      contribution {Copying {count, plural, one {# contribution} other {# contributions}}…}
      proposal {Copying {count, plural, one {# proposal} other {# proposals}}…}
      initiative {Copying {count, plural, one {# initiative} other {# initiatives}}…}
      petition {Copying {count, plural, one {# petition} other {# petitions}}…}
      comment {Copying {count, plural, one {# comment} other {# comments}}…}
      response {Copying {count, plural, one {# response} other {# responses}}…}
      suggestion {Copying {count, plural, one {# suggestion} other {# suggestions}}…}
      topic {Copying {count, plural, one {# topic} other {# topics}}…}
      post {Copying {count, plural, one {# post} other {# posts}}…}
      story {Copying {count, plural, one {# story} other {# stories}}…}
      observation {Copying {count, plural, one {# observation} other {# observations}}…}
      statement {Copying {count, plural, one {# statement} other {# statements}}…}
      other {Copying {count, plural, one {# input} other {# inputs}}…}
    }`,
  },
  batchCopiedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchCopiedDone',
    defaultMessage: `{inputTerm, select,
      idea {{count, plural, one {# idea} other {# ideas}} copied to {phase}}
      option {{count, plural, one {# option} other {# options}} copied to {phase}}
      project {{count, plural, one {# project} other {# projects}} copied to {phase}}
      question {{count, plural, one {# question} other {# questions}} copied to {phase}}
      issue {{count, plural, one {# issue} other {# issues}} copied to {phase}}
      contribution {{count, plural, one {# contribution} other {# contributions}} copied to {phase}}
      proposal {{count, plural, one {# proposal} other {# proposals}} copied to {phase}}
      initiative {{count, plural, one {# initiative} other {# initiatives}} copied to {phase}}
      petition {{count, plural, one {# petition} other {# petitions}} copied to {phase}}
      comment {{count, plural, one {# comment} other {# comments}} copied to {phase}}
      response {{count, plural, one {# response} other {# responses}} copied to {phase}}
      suggestion {{count, plural, one {# suggestion} other {# suggestions}} copied to {phase}}
      topic {{count, plural, one {# topic} other {# topics}} copied to {phase}}
      post {{count, plural, one {# post} other {# posts}} copied to {phase}}
      story {{count, plural, one {# story} other {# stories}} copied to {phase}}
      observation {{count, plural, one {# observation} other {# observations}} copied to {phase}}
      statement {{count, plural, one {# statement} other {# statements}} copied to {phase}}
      other {{count, plural, one {# input} other {# inputs}} copied to {phase}}
    }`,
  },
  batchDeleting: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchDeleting',
    defaultMessage: `{inputTerm, select,
      idea {Deleting {count, plural, one {# idea} other {# ideas}}…}
      option {Deleting {count, plural, one {# option} other {# options}}…}
      project {Deleting {count, plural, one {# project} other {# projects}}…}
      question {Deleting {count, plural, one {# question} other {# questions}}…}
      issue {Deleting {count, plural, one {# issue} other {# issues}}…}
      contribution {Deleting {count, plural, one {# contribution} other {# contributions}}…}
      proposal {Deleting {count, plural, one {# proposal} other {# proposals}}…}
      initiative {Deleting {count, plural, one {# initiative} other {# initiatives}}…}
      petition {Deleting {count, plural, one {# petition} other {# petitions}}…}
      comment {Deleting {count, plural, one {# comment} other {# comments}}…}
      response {Deleting {count, plural, one {# response} other {# responses}}…}
      suggestion {Deleting {count, plural, one {# suggestion} other {# suggestions}}…}
      topic {Deleting {count, plural, one {# topic} other {# topics}}…}
      post {Deleting {count, plural, one {# post} other {# posts}}…}
      story {Deleting {count, plural, one {# story} other {# stories}}…}
      observation {Deleting {count, plural, one {# observation} other {# observations}}…}
      statement {Deleting {count, plural, one {# statement} other {# statements}}…}
      other {Deleting {count, plural, one {# input} other {# inputs}}…}
    }`,
  },
  batchDeletedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchDeletedDone',
    defaultMessage: `{inputTerm, select,
      idea {{count, plural, one {# idea} other {# ideas}} deleted}
      option {{count, plural, one {# option} other {# options}} deleted}
      project {{count, plural, one {# project} other {# projects}} deleted}
      question {{count, plural, one {# question} other {# questions}} deleted}
      issue {{count, plural, one {# issue} other {# issues}} deleted}
      contribution {{count, plural, one {# contribution} other {# contributions}} deleted}
      proposal {{count, plural, one {# proposal} other {# proposals}} deleted}
      initiative {{count, plural, one {# initiative} other {# initiatives}} deleted}
      petition {{count, plural, one {# petition} other {# petitions}} deleted}
      comment {{count, plural, one {# comment} other {# comments}} deleted}
      response {{count, plural, one {# response} other {# responses}} deleted}
      suggestion {{count, plural, one {# suggestion} other {# suggestions}} deleted}
      topic {{count, plural, one {# topic} other {# topics}} deleted}
      post {{count, plural, one {# post} other {# posts}} deleted}
      story {{count, plural, one {# story} other {# stories}} deleted}
      observation {{count, plural, one {# observation} other {# observations}} deleted}
      statement {{count, plural, one {# statement} other {# statements}} deleted}
      other {{count, plural, one {# input} other {# inputs}} deleted}
    }`,
  },
  batchPostingUpdate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchPostingUpdate',
    defaultMessage: `{inputTerm, select,
      idea {Posting an official update on {count, plural, one {# idea} other {# ideas}}…}
      option {Posting an official update on {count, plural, one {# option} other {# options}}…}
      project {Posting an official update on {count, plural, one {# project} other {# projects}}…}
      question {Posting an official update on {count, plural, one {# question} other {# questions}}…}
      issue {Posting an official update on {count, plural, one {# issue} other {# issues}}…}
      contribution {Posting an official update on {count, plural, one {# contribution} other {# contributions}}…}
      proposal {Posting an official update on {count, plural, one {# proposal} other {# proposals}}…}
      initiative {Posting an official update on {count, plural, one {# initiative} other {# initiatives}}…}
      petition {Posting an official update on {count, plural, one {# petition} other {# petitions}}…}
      comment {Posting an official update on {count, plural, one {# comment} other {# comments}}…}
      response {Posting an official update on {count, plural, one {# response} other {# responses}}…}
      suggestion {Posting an official update on {count, plural, one {# suggestion} other {# suggestions}}…}
      topic {Posting an official update on {count, plural, one {# topic} other {# topics}}…}
      post {Posting an official update on {count, plural, one {# post} other {# posts}}…}
      story {Posting an official update on {count, plural, one {# story} other {# stories}}…}
      observation {Posting an official update on {count, plural, one {# observation} other {# observations}}…}
      other {Posting an official update on {count, plural, one {# input} other {# inputs}}…}
    }`,
  },
  batchUpdatePostedDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchUpdatePostedDone',
    defaultMessage: `{inputTerm, select,
      idea {Official update posted on {count, plural, one {# idea} other {# ideas}}}
      option {Official update posted on {count, plural, one {# option} other {# options}}}
      project {Official update posted on {count, plural, one {# project} other {# projects}}}
      question {Official update posted on {count, plural, one {# question} other {# questions}}}
      issue {Official update posted on {count, plural, one {# issue} other {# issues}}}
      contribution {Official update posted on {count, plural, one {# contribution} other {# contributions}}}
      proposal {Official update posted on {count, plural, one {# proposal} other {# proposals}}}
      initiative {Official update posted on {count, plural, one {# initiative} other {# initiatives}}}
      petition {Official update posted on {count, plural, one {# petition} other {# petitions}}}
      comment {Official update posted on {count, plural, one {# comment} other {# comments}}}
      response {Official update posted on {count, plural, one {# response} other {# responses}}}
      suggestion {Official update posted on {count, plural, one {# suggestion} other {# suggestions}}}
      topic {Official update posted on {count, plural, one {# topic} other {# topics}}}
      post {Official update posted on {count, plural, one {# post} other {# posts}}}
      story {Official update posted on {count, plural, one {# story} other {# stories}}}
      observation {Official update posted on {count, plural, one {# observation} other {# observations}}}
      other {Official update posted on {count, plural, one {# input} other {# inputs}}}
    }`,
  },
  officialUpdateRecipients: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdateRecipients',
    defaultMessage: `{inputTerm, select,
      idea {This update goes to {count, plural, one {# idea} other {# ideas}}}
      option {This update goes to {count, plural, one {# option} other {# options}}}
      project {This update goes to {count, plural, one {# project} other {# projects}}}
      question {This update goes to {count, plural, one {# question} other {# questions}}}
      issue {This update goes to {count, plural, one {# issue} other {# issues}}}
      contribution {This update goes to {count, plural, one {# contribution} other {# contributions}}}
      proposal {This update goes to {count, plural, one {# proposal} other {# proposals}}}
      initiative {This update goes to {count, plural, one {# initiative} other {# initiatives}}}
      petition {This update goes to {count, plural, one {# petition} other {# petitions}}}
      comment {This update goes to {count, plural, one {# comment} other {# comments}}}
      response {This update goes to {count, plural, one {# response} other {# responses}}}
      suggestion {This update goes to {count, plural, one {# suggestion} other {# suggestions}}}
      topic {This update goes to {count, plural, one {# topic} other {# topics}}}
      post {This update goes to {count, plural, one {# post} other {# posts}}}
      story {This update goes to {count, plural, one {# story} other {# stories}}}
      observation {This update goes to {count, plural, one {# observation} other {# observations}}}
      other {This update goes to {count, plural, one {# input} other {# inputs}}}
    }`,
  },
  countsLoadFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.countsLoadFailed',
    defaultMessage: 'Could not load these counts.',
  },
  batchPostUpdateFailedKept: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchPostUpdateFailedKept',
    defaultMessage:
      'Could not post on {failed} of {total}. Those are still selected and your update is kept, so you can send it again.',
  },
  officialUpdate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdate',
    defaultMessage: 'Official update',
  },
  officialUpdatePlaceholder: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdatePlaceholder',
    defaultMessage: 'Add an official update',
  },
  officialUpdateAuthor: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdateAuthor',
    defaultMessage: 'Name shown with the update',
  },
  officialUpdateAuthorPlaceholder: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdateAuthorPlaceholder',
    defaultMessage: 'Choose how people see your name',
  },
  officialUpdateDefaultAuthor: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdateDefaultAuthor',
    defaultMessage: 'The project team',
  },
  sendOfficialUpdate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.sendOfficialUpdate',
    defaultMessage: 'Send',
  },
  deleteTermTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.deleteTermTitle3',
    defaultMessage: `{inputTerm, select,
      idea {Are you sure you want to delete this idea?}
      option {Are you sure you want to delete this option?}
      project {Are you sure you want to delete this project?}
      question {Are you sure you want to delete this question?}
      issue {Are you sure you want to delete this issue?}
      contribution {Are you sure you want to delete this contribution?}
      proposal {Are you sure you want to delete this proposal?}
      initiative {Are you sure you want to delete this initiative?}
      petition {Are you sure you want to delete this petition?}
      comment {Are you sure you want to delete this comment?}
      response {Are you sure you want to delete this response?}
      suggestion {Are you sure you want to delete this suggestion?}
      topic {Are you sure you want to delete this topic?}
      post {Are you sure you want to delete this post?}
      story {Are you sure you want to delete this story?}
      observation {Are you sure you want to delete this observation?}
      statement {Are you sure you want to delete this statement?}
      other {Are you sure you want to delete this input?}
    }`,
  },
  deleteTermExplanation: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.deleteTermExplanation3',
    defaultMessage: `{inputTerm, select,
      idea {This means you will lose all data associated with this idea, like comments, reactions and votes. This action cannot be undone.}
      option {This means you will lose all data associated with this option, like comments, reactions and votes. This action cannot be undone.}
      project {This means you will lose all data associated with this project, like comments, reactions and votes. This action cannot be undone.}
      question {This means you will lose all data associated with this question, like comments, reactions and votes. This action cannot be undone.}
      issue {This means you will lose all data associated with this issue, like comments, reactions and votes. This action cannot be undone.}
      contribution {This means you will lose all data associated with this contribution, like comments, reactions and votes. This action cannot be undone.}
      proposal {This means you will lose all data associated with this proposal, like comments, reactions and votes. This action cannot be undone.}
      initiative {This means you will lose all data associated with this initiative, like comments, reactions and votes. This action cannot be undone.}
      petition {This means you will lose all data associated with this petition, like comments, reactions and votes. This action cannot be undone.}
      comment {This means you will lose all data associated with this comment, like comments, reactions and votes. This action cannot be undone.}
      response {This means you will lose all data associated with this response, like comments, reactions and votes. This action cannot be undone.}
      suggestion {This means you will lose all data associated with this suggestion, like comments, reactions and votes. This action cannot be undone.}
      topic {This means you will lose all data associated with this topic, like comments, reactions and votes. This action cannot be undone.}
      post {This means you will lose all data associated with this post, like comments, reactions and votes. This action cannot be undone.}
      story {This means you will lose all data associated with this story, like comments, reactions and votes. This action cannot be undone.}
      observation {This means you will lose all data associated with this observation, like comments, reactions and votes. This action cannot be undone.}
      statement {This means you will lose all data associated with this statement, like comments, reactions and votes. This action cannot be undone.}
      other {This means you will lose all data associated with this input, like comments, reactions and votes. This action cannot be undone.}
    }`,
  },
  deleteTermsTitle3: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.deleteTermsTitle4',
    defaultMessage: `{inputTerm, select,
      idea {Are you sure you want to delete {count, plural, one {# idea} other {# ideas}}?}
      option {Are you sure you want to delete {count, plural, one {# option} other {# options}}?}
      project {Are you sure you want to delete {count, plural, one {# project} other {# projects}}?}
      question {Are you sure you want to delete {count, plural, one {# question} other {# questions}}?}
      issue {Are you sure you want to delete {count, plural, one {# issue} other {# issues}}?}
      contribution {Are you sure you want to delete {count, plural, one {# contribution} other {# contributions}}?}
      proposal {Are you sure you want to delete {count, plural, one {# proposal} other {# proposals}}?}
      initiative {Are you sure you want to delete {count, plural, one {# initiative} other {# initiatives}}?}
      petition {Are you sure you want to delete {count, plural, one {# petition} other {# petitions}}?}
      comment {Are you sure you want to delete {count, plural, one {# comment} other {# comments}}?}
      response {Are you sure you want to delete {count, plural, one {# response} other {# responses}}?}
      suggestion {Are you sure you want to delete {count, plural, one {# suggestion} other {# suggestions}}?}
      topic {Are you sure you want to delete {count, plural, one {# topic} other {# topics}}?}
      post {Are you sure you want to delete {count, plural, one {# post} other {# posts}}?}
      story {Are you sure you want to delete {count, plural, one {# story} other {# stories}}?}
      observation {Are you sure you want to delete {count, plural, one {# observation} other {# observations}}?}
      statement {Are you sure you want to delete {count, plural, one {# statement} other {# statements}}?}
      other {Are you sure you want to delete {count, plural, one {# input} other {# inputs}}?}
    }`,
  },
  deleteTermsExplanation: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.deleteTermsExplanation3',
    defaultMessage: `{inputTerm, select,
      idea {This means you will lose all data associated with these ideas, like comments, reactions and votes. This action cannot be undone.}
      option {This means you will lose all data associated with these options, like comments, reactions and votes. This action cannot be undone.}
      project {This means you will lose all data associated with these projects, like comments, reactions and votes. This action cannot be undone.}
      question {This means you will lose all data associated with these questions, like comments, reactions and votes. This action cannot be undone.}
      issue {This means you will lose all data associated with these issues, like comments, reactions and votes. This action cannot be undone.}
      contribution {This means you will lose all data associated with these contributions, like comments, reactions and votes. This action cannot be undone.}
      proposal {This means you will lose all data associated with these proposals, like comments, reactions and votes. This action cannot be undone.}
      initiative {This means you will lose all data associated with these initiatives, like comments, reactions and votes. This action cannot be undone.}
      petition {This means you will lose all data associated with these petitions, like comments, reactions and votes. This action cannot be undone.}
      comment {This means you will lose all data associated with these comments, like comments, reactions and votes. This action cannot be undone.}
      response {This means you will lose all data associated with these responses, like comments, reactions and votes. This action cannot be undone.}
      suggestion {This means you will lose all data associated with these suggestions, like comments, reactions and votes. This action cannot be undone.}
      topic {This means you will lose all data associated with these topics, like comments, reactions and votes. This action cannot be undone.}
      post {This means you will lose all data associated with these posts, like comments, reactions and votes. This action cannot be undone.}
      story {This means you will lose all data associated with these stories, like comments, reactions and votes. This action cannot be undone.}
      observation {This means you will lose all data associated with these observations, like comments, reactions and votes. This action cannot be undone.}
      statement {This means you will lose all data associated with these statements, like comments, reactions and votes. This action cannot be undone.}
      other {This means you will lose all data associated with these inputs, like comments, reactions and votes. This action cannot be undone.}
    }`,
  },
  batchStatus: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchStatus',
    defaultMessage: 'Status',
  },
  batchAssign: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchAssign',
    defaultMessage: 'Assign',
  },
  batchTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.batchTags',
    defaultMessage: 'Tags',
  },
  copyToPhase: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.copyToPhase',
    defaultMessage: 'Copy to phase',
  },
  statusChangeNotifies: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.statusChangeNotifies',
    defaultMessage:
      'The authors and other contributors get a notification of the new status.',
  },
  downloadExcelTemplate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.downloadExcelTemplate',
    defaultMessage: 'Download the Excel template',
  },
  officialUpdateLocked: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.officialUpdateLocked',
    defaultMessage:
      'Sending again repeats this update. Edit it to send a new one instead.',
  },
  editOfficialUpdate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.editOfficialUpdate',
    defaultMessage: 'Edit',
  },
  keepsOnePhase: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.keepsOnePhase',
    defaultMessage: 'It has to stay in at least one phase.',
  },
  noOtherPhasesForTerms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noOtherPhasesForTerms3',
    defaultMessage: `{inputTerm, select,
      idea {There is no other phase that can hold ideas.}
      option {There is no other phase that can hold options.}
      project {There is no other phase that can hold projects.}
      question {There is no other phase that can hold questions.}
      issue {There is no other phase that can hold issues.}
      contribution {There is no other phase that can hold contributions.}
      proposal {There is no other phase that can hold proposals.}
      initiative {There is no other phase that can hold initiatives.}
      petition {There is no other phase that can hold petitions.}
      comment {There is no other phase that can hold comments.}
      response {There is no other phase that can hold responses.}
      suggestion {There is no other phase that can hold suggestions.}
      topic {There is no other phase that can hold topics.}
      post {There is no other phase that can hold posts.}
      story {There is no other phase that can hold stories.}
      observation {There is no other phase that can hold observations.}
      other {There is no other phase that can hold inputs.}
    }`,
  },

  previousTerm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.previousTerm3',
    defaultMessage: `{inputTerm, select,
      idea {Previous idea}
      option {Previous option}
      project {Previous project}
      question {Previous question}
      issue {Previous issue}
      contribution {Previous contribution}
      proposal {Previous proposal}
      initiative {Previous initiative}
      petition {Previous petition}
      comment {Previous comment}
      response {Previous response}
      suggestion {Previous suggestion}
      topic {Previous topic}
      post {Previous post}
      story {Previous story}
      observation {Previous observation}
      other {Previous input}
    }`,
  },
  nextTerm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.nextTerm3',
    defaultMessage: `{inputTerm, select,
      idea {Next idea}
      option {Next option}
      project {Next project}
      question {Next question}
      issue {Next issue}
      contribution {Next contribution}
      proposal {Next proposal}
      initiative {Next initiative}
      petition {Next petition}
      comment {Next comment}
      response {Next response}
      suggestion {Next suggestion}
      topic {Next topic}
      post {Next post}
      story {Next story}
      observation {Next observation}
      other {Next input}
    }`,
  },
  postedBy: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.postedBy',
    defaultMessage: 'Posted by {author}',
  },
  position: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.position',
    defaultMessage: '{position} of {total}',
  },
  edit: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.edit',
    defaultMessage: 'Edit',
  },
  editTerm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.editTerm3',
    defaultMessage: `{inputTerm, select,
      idea {Edit idea}
      option {Edit option}
      project {Edit project}
      question {Edit question}
      issue {Edit issue}
      contribution {Edit contribution}
      proposal {Edit proposal}
      initiative {Edit initiative}
      petition {Edit petition}
      comment {Edit comment}
      response {Edit response}
      suggestion {Edit suggestion}
      topic {Edit topic}
      post {Edit post}
      story {Edit story}
      observation {Edit observation}
      other {Edit input}
    }`,
  },
  save: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.save',
    defaultMessage: 'Save',
  },
  viewOnSite: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.viewOnSite',
    defaultMessage: 'View on the site',
  },
  delete: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.delete',
    defaultMessage: 'Delete',
  },
  phase: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.phase',
    defaultMessage: 'Phase',
  },
  phases: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.phases',
    defaultMessage: 'Phases',
  },
  addTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.addTag',
    defaultMessage: 'Add tag',
  },

  waitingForResponse: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.waitingForResponse',
    defaultMessage: 'Waiting for a response',
  },
  stillGatheringSupport: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.stillGatheringSupport',
    defaultMessage: 'Still gathering support',
  },
  offlineVotes: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.offlineVotes',
    defaultMessage: 'Offline votes',
  },
  autoShareResults: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.autoShareResults',
    defaultMessage: 'Auto-share results',
  },
  autoShareNotice: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.autoShareNotice',
    defaultMessage:
      'Voting results are shared on the platform and via email to participants on {date}, when the phase ends.',
  },
  autoShareNoticeNoEndDate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.autoShareNoticeNoEndDate',
    defaultMessage:
      'Voting results are shared on the platform and via email to participants when the phase ends.',
  },
  autoShareNoticeEnded: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.autoShareNoticeEnded',
    defaultMessage:
      'This phase has ended, so its voting results are public on the platform.',
  },
  offlineCollection: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.offlineCollection',
    defaultMessage: 'Offline collection',
  },
  export: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.export',
    defaultMessage: 'Export',
  },

  addInput: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.addInput',
    defaultMessage: `{inputTerm, select,
      idea {Add an idea}
      option {Add an option}
      project {Add a project}
      question {Add a question}
      issue {Add an issue}
      contribution {Add a contribution}
      proposal {Add a proposal}
      initiative {Add an initiative}
      petition {Add a petition}
      comment {Add a comment}
      response {Add a response}
      suggestion {Add a suggestion}
      topic {Add a topic}
      post {Add a post}
      story {Add a story}
      observation {Add an observation}
      other {Add an input}
    }`,
  },
  importPaperForm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.importPaperForm',
    defaultMessage: 'Import paper form',
  },
  importSpreadsheet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.importSpreadsheet',
    defaultMessage: 'Import spreadsheet',
  },
  paperAndExcelForms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.paperAndExcelForms',
    defaultMessage: 'Paper and Excel forms',
  },
  noOfflineForm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noOfflineForm',
    defaultMessage: 'No offline version of this form yet. {downloadLink}.',
  },
  downloadFromForm: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.downloadFromForm2',
    defaultMessage: `{inputTerm, select,
      idea {Download it from the idea form}
      option {Download it from the option form}
      project {Download it from the project form}
      question {Download it from the question form}
      issue {Download it from the issue form}
      contribution {Download it from the contribution form}
      proposal {Download it from the proposal form}
      initiative {Download it from the initiative form}
      petition {Download it from the petition form}
      comment {Download it from the comment form}
      response {Download it from the response form}
      suggestion {Download it from the suggestion form}
      topic {Download it from the topic form}
      post {Download it from the post form}
      story {Download it from the story form}
      observation {Download it from the observation form}
      other {Download it from the input form}
    }`,
  },
  downloadFromSurvey: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.downloadFromSurvey',
    defaultMessage: 'Download it from the survey',
  },
  paperForms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.paperForms',
    defaultMessage: 'Paper forms',
  },
  paperFormsDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.paperFormsDescription2',
    defaultMessage: `{inputTerm, select,
      idea {Import ideas collected on paper}
      option {Import options collected on paper}
      project {Import projects collected on paper}
      question {Import questions collected on paper}
      issue {Import issues collected on paper}
      contribution {Import contributions collected on paper}
      proposal {Import proposals collected on paper}
      initiative {Import initiatives collected on paper}
      petition {Import petitions collected on paper}
      comment {Import comments collected on paper}
      response {Import responses collected on paper}
      suggestion {Import suggestions collected on paper}
      topic {Import topics collected on paper}
      post {Import posts collected on paper}
      story {Import stories collected on paper}
      observation {Import observations collected on paper}
      other {Import inputs collected on paper}
    }`,
  },
  spreadsheetDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.spreadsheetDescription2',
    defaultMessage: `{inputTerm, select,
      idea {Import ideas collected in another tool or on paper}
      option {Import options collected in another tool or on paper}
      project {Import projects collected in another tool or on paper}
      question {Import questions collected in another tool or on paper}
      issue {Import issues collected in another tool or on paper}
      contribution {Import contributions collected in another tool or on paper}
      proposal {Import proposals collected in another tool or on paper}
      initiative {Import initiatives collected in another tool or on paper}
      petition {Import petitions collected in another tool or on paper}
      comment {Import comments collected in another tool or on paper}
      response {Import responses collected in another tool or on paper}
      suggestion {Import suggestions collected in another tool or on paper}
      topic {Import topics collected in another tool or on paper}
      post {Import posts collected in another tool or on paper}
      story {Import stories collected in another tool or on paper}
      observation {Import observations collected in another tool or on paper}
      other {Import inputs collected in another tool or on paper}
    }`,
  },
  channelOnline: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelOnline',
    defaultMessage: 'Online',
  },
  channelPaper2: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelPaper2',
    defaultMessage: 'Paper form',
  },
  channelSpreadsheet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelSpreadsheet',
    defaultMessage: 'Spreadsheet',
  },
  channelEmail: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelEmail',
    defaultMessage: 'Email',
  },
  channelWhatsapp: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelWhatsapp',
    defaultMessage: 'WhatsApp',
  },
  channelSms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelSms',
    defaultMessage: 'SMS',
  },
  channelAudio: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelAudio',
    defaultMessage: 'Audio',
  },
  channelPhone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.channelPhone',
    defaultMessage: 'Phone',
  },
  likelySpam: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.likelySpam',
    defaultMessage: 'Likely spam',
  },
  likelySpamReasons: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.likelySpamReasons',
    defaultMessage: 'Likely spam: {reasons}',
  },
  spamReasonDuplicate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.spamReasonDuplicate',
    defaultMessage: 'the same text as an earlier input',
  },
  spamReasonBurst: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.spamReasonBurst',
    defaultMessage: 'sent with many similar inputs within minutes',
  },
  spamReasonGibberish: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.spamReasonGibberish',
    defaultMessage: 'random letters',
  },
  spamReasonLinks: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.spamReasonLinks',
    defaultMessage: 'mostly links',
  },
  notSpam: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.notSpam',
    defaultMessage: 'Not spam',
  },
  notSpamDone: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.notSpamDone',
    defaultMessage: 'Marked {count} as not spam',
  },
  notSpamFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.notSpamFailed',
    defaultMessage: 'Could not mark as not spam. Please try again.',
  },
  availableOnceInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.availableOnceInputs',
    defaultMessage: `{inputTerm, select,
      idea {Available once this phase has ideas}
      option {Available once this phase has options}
      project {Available once this phase has projects}
      question {Available once this phase has questions}
      issue {Available once this phase has issues}
      contribution {Available once this phase has contributions}
      proposal {Available once this phase has proposals}
      initiative {Available once this phase has initiatives}
      petition {Available once this phase has petitions}
      comment {Available once this phase has comments}
      response {Available once this phase has responses}
      suggestion {Available once this phase has suggestions}
      topic {Available once this phase has topics}
      post {Available once this phase has posts}
      story {Available once this phase has stories}
      observation {Available once this phase has observations}
      other {Available once this phase has inputs}
    }`,
  },
  phaseStartsOn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.phaseStartsOn',
    defaultMessage: `{inputTerm, select,
      idea {This phase starts on {startDate}. Ideas show here once it opens.}
      option {This phase starts on {startDate}. Options show here once it opens.}
      project {This phase starts on {startDate}. Projects show here once it opens.}
      question {This phase starts on {startDate}. Questions show here once it opens.}
      issue {This phase starts on {startDate}. Issues show here once it opens.}
      contribution {This phase starts on {startDate}. Contributions show here once it opens.}
      proposal {This phase starts on {startDate}. Proposals show here once it opens.}
      initiative {This phase starts on {startDate}. Initiatives show here once it opens.}
      petition {This phase starts on {startDate}. Petitions show here once it opens.}
      comment {This phase starts on {startDate}. Comments show here once it opens.}
      response {This phase starts on {startDate}. Responses show here once it opens.}
      suggestion {This phase starts on {startDate}. Suggestions show here once it opens.}
      topic {This phase starts on {startDate}. Topics show here once it opens.}
      post {This phase starts on {startDate}. Posts show here once it opens.}
      story {This phase starts on {startDate}. Stories show here once it opens.}
      observation {This phase starts on {startDate}. Observations show here once it opens.}
      other {This phase starts on {startDate}. Inputs show here once it opens.}
    }`,
  },
  noMatchingInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noMatchingInputs',
    defaultMessage: `{inputTerm, select,
      idea {No ideas match these filters.}
      option {No options match these filters.}
      project {No projects match these filters.}
      question {No questions match these filters.}
      issue {No issues match these filters.}
      contribution {No contributions match these filters.}
      proposal {No proposals match these filters.}
      initiative {No initiatives match these filters.}
      petition {No petitions match these filters.}
      comment {No comments match these filters.}
      response {No responses match these filters.}
      suggestion {No suggestions match these filters.}
      topic {No topics match these filters.}
      post {No posts match these filters.}
      story {No stories match these filters.}
      observation {No observations match these filters.}
      other {No inputs match these filters.}
    }`,
  },
  clearFilters: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.clearFilters',
    defaultMessage: 'Clear filters',
  },
  noSearchMatches: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noSearchMatches',
    defaultMessage: 'Nothing matches your search',
  },
  noSearchMatchesDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noSearchMatchesDescription',
    defaultMessage:
      'Try other words, or clear the search and filters to see everything.',
  },
  clearSearchAndFilters: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.clearSearchAndFilters',
    defaultMessage: 'Clear search and filters',
  },
  copyOrRemovePhase: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.copyOrRemovePhase',
    defaultMessage: 'Copy to or remove from phase',
  },
  loadingMore: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.loadingMore',
    defaultMessage: 'Loading more',
  },
  filterOptions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterOptions',
    defaultMessage: 'Filter options',
  },
  filterOptionsPlaceholder: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterOptionsPlaceholder',
    defaultMessage: 'Filter…',
  },
  autoTagsFilterBeforeRun: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.autoTagsFilterBeforeRun',
    defaultMessage: 'Run Auto-tag in the side panel to filter by auto tags',
  },
  noAutoTagsYet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noAutoTagsYet',
    defaultMessage: 'No auto tags yet',
  },
  filterFlags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.filterFlags',
    defaultMessage: 'Flags',
  },
  newInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.newInputs',
    defaultMessage: `{inputTerm, select,
      idea {New ideas}
      option {New options}
      project {New projects}
      question {New questions}
      issue {New issues}
      contribution {New contributions}
      proposal {New proposals}
      initiative {New initiatives}
      petition {New petitions}
      comment {New comments}
      response {New responses}
      suggestion {New suggestions}
      topic {New topics}
      post {New posts}
      story {New stories}
      observation {New observations}
      other {New inputs}
    }`,
  },
  newComments: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.newComments',
    defaultMessage: 'New comments',
  },
  noInputsYet: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.noInputsYet',
    defaultMessage: `{inputTerm, select,
      idea {No ideas in this phase yet.}
      option {No options in this phase yet.}
      project {No projects in this phase yet.}
      question {No questions in this phase yet.}
      issue {No issues in this phase yet.}
      contribution {No contributions in this phase yet.}
      proposal {No proposals in this phase yet.}
      initiative {No initiatives in this phase yet.}
      petition {No petitions in this phase yet.}
      comment {No comments in this phase yet.}
      response {No responses in this phase yet.}
      suggestion {No suggestions in this phase yet.}
      topic {No topics in this phase yet.}
      post {No posts in this phase yet.}
      story {No stories in this phase yet.}
      observation {No observations in this phase yet.}
      other {No inputs in this phase yet.}
    }`,
  },
  importInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.importInputs',
    defaultMessage: `{inputTerm, select,
      idea {Import ideas}
      option {Import options}
      project {Import projects}
      question {Import questions}
      issue {Import issues}
      contribution {Import contributions}
      proposal {Import proposals}
      initiative {Import initiatives}
      petition {Import petitions}
      comment {Import comments}
      response {Import responses}
      suggestion {Import suggestions}
      topic {Import topics}
      post {Import posts}
      story {Import stories}
      observation {Import observations}
      other {Import inputs}
    }`,
  },
  moreActions: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.moreActions',
    defaultMessage: 'More actions',
  },
  deleteTerms: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.deleteTerms3',
    defaultMessage: `{inputTerm, select,
      idea {Delete {count, plural, one {# idea} other {# ideas}}}
      option {Delete {count, plural, one {# option} other {# options}}}
      project {Delete {count, plural, one {# project} other {# projects}}}
      question {Delete {count, plural, one {# question} other {# questions}}}
      issue {Delete {count, plural, one {# issue} other {# issues}}}
      contribution {Delete {count, plural, one {# contribution} other {# contributions}}}
      proposal {Delete {count, plural, one {# proposal} other {# proposals}}}
      initiative {Delete {count, plural, one {# initiative} other {# initiatives}}}
      petition {Delete {count, plural, one {# petition} other {# petitions}}}
      comment {Delete {count, plural, one {# comment} other {# comments}}}
      response {Delete {count, plural, one {# response} other {# responses}}}
      suggestion {Delete {count, plural, one {# suggestion} other {# suggestions}}}
      topic {Delete {count, plural, one {# topic} other {# topics}}}
      post {Delete {count, plural, one {# post} other {# posts}}}
      story {Delete {count, plural, one {# story} other {# stories}}}
      observation {Delete {count, plural, one {# observation} other {# observations}}}
      statement {Delete {count, plural, one {# statement} other {# statements}}}
      other {Delete {count, plural, one {# input} other {# inputs}}}
    }`,
  },
  flagRow: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.flagRow',
    defaultMessage: 'Flag',
  },
  flagDuplicate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.flagDuplicate',
    defaultMessage: 'Likely duplicate',
  },
  flagBurst: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.flagBurst',
    defaultMessage: 'Posted in a burst',
  },
  keepBoth: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.keepBoth',
    defaultMessage: 'Keep both',
  },
  deleteDuplicate: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.deleteDuplicate',
    defaultMessage: 'Delete duplicate',
  },
  notAProblem: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.notAProblem',
    defaultMessage: 'Not a problem',
  },
  locationRow: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.locationRow',
    defaultMessage: 'Location',
  },
  summarizeComments: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.summarizeComments',
    defaultMessage: 'Summarize comments',
  },
  aiSummary: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.aiSummary',
    defaultMessage: 'AI summary',
  },
  refreshSummary: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.refreshSummary',
    defaultMessage: 'Refresh',
  },
  summarizingComments: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.summarizingComments',
    defaultMessage:
      'Summarizing {count, plural, one {# comment} other {# comments}}…',
  },
  commentsRead: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.commentsRead',
    defaultMessage: '{count, plural, one {# comment} other {# comments}} read',
  },
  summaryFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.summaryFailed',
    defaultMessage: 'The summary could not be made. Nothing was changed.',
  },
});
