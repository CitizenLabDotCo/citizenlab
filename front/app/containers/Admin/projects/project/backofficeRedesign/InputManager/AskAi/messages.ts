import { defineMessages } from 'react-intl';

export default defineMessages({
  askAi: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.askAi',
    defaultMessage: 'Ask AI',
  },
  close: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.close',
    defaultMessage: 'Close Ask AI',
  },
  scopeFiltered: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.scopeFiltered',
    defaultMessage: 'Questions about these {countLabel} (filters applied)',
  },
  scopeAll: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.scopeAll',
    defaultMessage: 'Questions about all {countLabel} in the list',
  },
  scopeCapped: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.scopeCapped',
    defaultMessage: 'AI reads the {max} most recent of them.',
  },
  intro: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.intro',
    defaultMessage:
      'Ask anything about these {countLabel}. Each answer points to the inputs it is based on.',
  },
  suggestionCommon: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.suggestionCommon',
    defaultMessage: 'What comes up most often?',
  },
  suggestionDisagree: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.suggestionDisagree',
    defaultMessage: 'What do people disagree about?',
  },
  suggestionSummary: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.suggestionSummary',
    defaultMessage: 'Summarise the main requests in plain language',
  },
  questionLabel: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.questionLabel',
    defaultMessage: 'Your question',
  },
  ask: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.ask',
    defaultMessage: 'Ask',
  },
  askFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.askFailed',
    defaultMessage: 'The question could not be sent. Try again.',
  },
  noInputs: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.noInputs',
    defaultMessage: 'There is nothing in the list to ask about.',
  },
  disclaimer: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.disclaimer',
    defaultMessage: 'AI can make mistakes; check the cited inputs.',
  },
  thinking: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.thinking',
    defaultMessage: 'Reading the inputs…',
  },
  failed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.failed',
    defaultMessage: 'AI could not answer this question. Try asking it again.',
  },
  basedOn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.basedOn',
    defaultMessage: 'Based on {countLabel}.',
  },
  basedOnCapped: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.basedOnCapped',
    defaultMessage:
      'Based on the {countLabel} that came in last: more matched the filters.',
  },
  showThese: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.showThese',
    defaultMessage: 'Show these {count}',
  },
  openCitation: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.openCitation',
    defaultMessage: 'Open cited input {number}',
  },
  citedFilter: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.AskAi.citedFilter',
    defaultMessage: 'Cited in an AI answer ({count})',
  },
});
