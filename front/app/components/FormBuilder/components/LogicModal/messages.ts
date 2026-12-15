import { defineMessages } from 'react-intl';

export default defineMessages({
  titleForPage: {
    id: 'app.components.formBuilder.logicModal.titleForPage',
    defaultMessage: 'Logic of {page}',
  },
  pageTitle: {
    id: 'app.components.formBuilder.logicModal.pageTitle',
    defaultMessage: 'Page {number}: {title}',
  },
  untitledPage: {
    id: 'app.components.formBuilder.logicModal.untitledPage',
    defaultMessage: 'Page {number}',
  },
  ending: {
    id: 'app.components.formBuilder.logicModal.ending',
    defaultMessage: 'Ending',
  },
  tabs: {
    id: 'app.components.formBuilder.logicModal.tabs',
    defaultMessage: 'Kind of logic',
  },
  goToTab: {
    id: 'app.components.formBuilder.logicModal.goToTab2',
    defaultMessage: 'Go to',
  },
  showAndHideTab: {
    id: 'app.components.formBuilder.logicModal.showAndHideTab2',
    defaultMessage: 'Show and hide',
  },
  addRule: {
    id: 'app.components.formBuilder.logicModal.addRule',
    defaultMessage: 'Add rule',
  },
  noJumpSources: {
    id: 'app.components.formBuilder.logicModal.noJumpSources2',
    defaultMessage:
      'Add a single choice, linear scale, rating, sentiment scale or number question to this page first',
  },
  noJumpTargets: {
    id: 'app.components.formBuilder.logicModal.noJumpTargets',
    defaultMessage: 'There is no page after this one to go to',
  },
  rulesHint: {
    id: 'app.components.formBuilder.logicModal.rulesHint',
    defaultMessage:
      'Rules run from top to bottom and the first one that applies wins',
  },
  noRules: {
    id: 'app.components.formBuilder.logicModal.noRules',
    defaultMessage: 'No rules on this page yet',
  },
  goTo: {
    id: 'app.components.formBuilder.logicModal.goTo',
    defaultMessage: 'Go to {page}',
  },
  summary: {
    id: 'app.components.formBuilder.logicModal.summary',
    defaultMessage: 'If {question} {operator} {answers}',
  },
  summaryWithoutAnswers: {
    id: 'app.components.formBuilder.logicModal.summaryWithoutAnswers',
    defaultMessage: 'If {question} {operator}',
  },
  if: {
    id: 'app.components.formBuilder.logicModal.if',
    defaultMessage: 'If',
  },
  then: {
    id: 'app.components.formBuilder.logicModal.then',
    defaultMessage: 'Then',
  },
  question: {
    id: 'app.components.formBuilder.logicModal.question',
    defaultMessage: 'Question',
  },
  operator: {
    id: 'app.components.formBuilder.logicModal.operator',
    defaultMessage: 'Condition',
  },
  statement: {
    id: 'app.components.formBuilder.logicModal.statement',
    defaultMessage: 'Statement',
  },
  questionStatement: {
    id: 'app.components.formBuilder.logicModal.questionStatement',
    defaultMessage: '{question}: {statement}',
  },
  scaleValueWithLabel: {
    id: 'app.components.formBuilder.logicModal.scaleValueWithLabel',
    defaultMessage: '{number} - {label}',
  },
  answer: {
    id: 'app.components.formBuilder.logicModal.answer',
    defaultMessage: 'Answer',
  },
  answers: {
    id: 'app.components.formBuilder.logicModal.answers',
    defaultMessage: 'Answers',
  },
  target: {
    id: 'app.components.formBuilder.logicModal.target',
    defaultMessage: 'Page to go to',
  },
  otherwiseGoTo: {
    id: 'app.components.formBuilder.logicModal.otherwiseGoTo',
    defaultMessage: 'Otherwise, go to',
  },
  afterThisPageGoTo: {
    id: 'app.components.formBuilder.logicModal.afterThisPageGoTo',
    defaultMessage: 'After this page, go to',
  },
  nextPage: {
    id: 'app.components.formBuilder.logicModal.nextPage',
    defaultMessage: 'Next page',
  },
  ruleActions: {
    id: 'app.components.formBuilder.logicModal.ruleActions',
    defaultMessage: 'Rule actions',
  },
  moveUp: {
    id: 'app.components.formBuilder.logicModal.moveUp',
    defaultMessage: 'Move up',
  },
  moveDown: {
    id: 'app.components.formBuilder.logicModal.moveDown',
    defaultMessage: 'Move down',
  },
  delete: {
    id: 'app.components.formBuilder.logicModal.delete',
    defaultMessage: 'Delete',
  },
  runsFirst: {
    id: 'app.components.formBuilder.logicModal.runsFirst',
    defaultMessage:
      '{count, plural, one {Rule {rules} runs first when both apply.} other {Rules {rules} run first when they also apply.}}',
  },
  runThisFirst: {
    id: 'app.components.formBuilder.logicModal.runThisFirst',
    defaultMessage: 'Run this first',
  },
  targetError: {
    id: 'app.components.formBuilder.logicModal.targetError',
    defaultMessage: 'Pick a page after this one',
  },
  answersError: {
    id: 'app.components.formBuilder.logicModal.answersError',
    defaultMessage: 'Pick at least one answer',
  },
  is: {
    id: 'app.components.formBuilder.logicModal.is',
    defaultMessage: 'is',
  },
  isLessThan: {
    id: 'app.components.formBuilder.logicModal.isLessThan',
    defaultMessage: 'is less than',
  },
  isAtMost: {
    id: 'app.components.formBuilder.logicModal.isAtMost',
    defaultMessage: 'is at most',
  },
  isMoreThan: {
    id: 'app.components.formBuilder.logicModal.isMoreThan',
    defaultMessage: 'is more than',
  },
  isAtLeast: {
    id: 'app.components.formBuilder.logicModal.isAtLeast',
    defaultMessage: 'is at least',
  },
  isEqualTo: {
    id: 'app.components.formBuilder.logicModal.isEqualTo',
    defaultMessage: 'is equal to',
  },
  number: {
    id: 'app.components.formBuilder.logicModal.number',
    defaultMessage: 'Number',
  },
  numberError: {
    id: 'app.components.formBuilder.logicModal.numberError',
    defaultMessage: 'Enter a number',
  },
  isAnsweredButNot: {
    id: 'app.components.formBuilder.logicModal.isAnsweredButNot',
    defaultMessage: 'is answered, but not with',
  },
  includes: {
    id: 'app.components.formBuilder.logicModal.includes',
    defaultMessage: 'includes',
  },
  includesOtherThan: {
    id: 'app.components.formBuilder.logicModal.includesOtherThan',
    defaultMessage: 'includes something other than',
  },
  isAnswered: {
    id: 'app.components.formBuilder.logicModal.isAnswered',
    defaultMessage: 'is answered',
  },
  isNotAnswered: {
    id: 'app.components.formBuilder.logicModal.isNotAnswered',
    defaultMessage: 'is not answered',
  },
  addCondition: {
    id: 'app.components.formBuilder.logicModal.addCondition',
    defaultMessage: 'Add condition',
  },
  addAnotherCondition: {
    id: 'app.components.formBuilder.logicModal.addAnotherCondition',
    defaultMessage: 'Add another condition',
  },
  and: {
    id: 'app.components.formBuilder.logicModal.and',
    defaultMessage: 'And',
  },
  or: {
    id: 'app.components.formBuilder.logicModal.or',
    defaultMessage: 'Or',
  },
  match: {
    id: 'app.components.formBuilder.logicModal.match',
    defaultMessage: 'Which conditions must be true',
  },
  matchAll: {
    id: 'app.components.formBuilder.logicModal.matchAll',
    defaultMessage: 'All conditions must be true',
  },
  matchAny: {
    id: 'app.components.formBuilder.logicModal.matchAny',
    defaultMessage: 'At least one condition must be true',
  },
  removeCondition: {
    id: 'app.components.formBuilder.logicModal.removeCondition',
    defaultMessage: 'Remove condition',
  },
  maxConditions: {
    id: 'app.components.formBuilder.logicModal.maxConditions',
    defaultMessage: 'A rule can have up to {max} conditions',
  },
  summaryAndMore: {
    id: 'app.components.formBuilder.logicModal.summaryAndMore',
    defaultMessage:
      '{condition}, and {count, plural, one {# more condition} other {# more conditions}}',
  },
  summaryOrMore: {
    id: 'app.components.formBuilder.logicModal.summaryOrMore',
    defaultMessage:
      '{condition}, or {count, plural, one {# more condition} other {# more conditions}}',
  },
  thisPage: {
    id: 'app.components.formBuilder.logicModal.thisPage',
    defaultMessage: 'This page',
  },
  needsEarlierQuestion: {
    id: 'app.components.formBuilder.logicModal.needsEarlierQuestion',
    defaultMessage: 'Needs an earlier question',
  },
  hasCondition: {
    id: 'app.components.formBuilder.logicModal.hasCondition',
    defaultMessage: 'Already has a condition',
  },
  noConditions: {
    id: 'app.components.formBuilder.logicModal.noConditions',
    defaultMessage: 'Everyone sees this page and all its questions',
  },
  show: {
    id: 'app.components.formBuilder.logicModal.show',
    defaultMessage: 'Show {question}',
  },
  showThisPage: {
    id: 'app.components.formBuilder.logicModal.showThisPage',
    defaultMessage: 'Show this page',
  },
  conditionActions: {
    id: 'app.components.formBuilder.logicModal.conditionActions',
    defaultMessage: 'Condition actions',
  },
  questionError: {
    id: 'app.components.formBuilder.logicModal.questionError',
    defaultMessage: 'Pick a question that comes before this one',
  },
  hiddenQuestionNote: {
    id: 'app.components.formBuilder.logicModal.hiddenQuestionNote',
    defaultMessage:
      'Respondents who don’t see the question never have to answer it, even when it’s required.',
  },
  isOneOf: {
    id: 'app.components.formBuilder.logicModal.isOneOf',
    defaultMessage: 'is one of',
  },
  includesNoneOf: {
    id: 'app.components.formBuilder.logicModal.includesNoneOf',
    defaultMessage: 'is answered, but includes none of',
  },
  includesAnyOf: {
    id: 'app.components.formBuilder.logicModal.includesAnyOf',
    defaultMessage: 'includes any of',
  },
  includesAllOf: {
    id: 'app.components.formBuilder.logicModal.includesAllOf',
    defaultMessage: 'includes all of',
  },
});
