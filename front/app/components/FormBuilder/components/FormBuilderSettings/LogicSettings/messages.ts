import { defineMessages } from 'react-intl';

export default defineMessages({
  showQuestionWhen: {
    id: 'app.components.formBuilder.displayCondition.showQuestionWhen',
    defaultMessage: 'Show this question when',
  },
  showPageWhen: {
    id: 'app.components.formBuilder.displayCondition.showPageWhen',
    defaultMessage: 'Show this page when',
  },
  alwaysShownQuestion: {
    id: 'app.components.formBuilder.displayCondition.alwaysShownQuestion',
    defaultMessage: 'Everyone sees this question.',
  },
  alwaysShownPage: {
    id: 'app.components.formBuilder.displayCondition.alwaysShownPage',
    defaultMessage: 'Everyone sees this page.',
  },
  noSourcesQuestion: {
    id: 'app.components.formBuilder.displayCondition.noSourcesQuestion',
    defaultMessage:
      'Everyone sees this question. To show it only for some answers, add a question before it.',
  },
  noSourcesPage: {
    id: 'app.components.formBuilder.displayCondition.noSourcesPage',
    defaultMessage:
      'Everyone sees this page. To show it only for some answers, add a question on an earlier page.',
  },
  addCondition: {
    id: 'app.components.formBuilder.displayCondition.addCondition',
    defaultMessage: 'Add a condition',
  },
  removeCondition: {
    id: 'app.components.formBuilder.displayCondition.removeCondition',
    defaultMessage: 'Remove the condition',
  },
  questionLabel: {
    id: 'app.components.formBuilder.displayCondition.questionLabel',
    defaultMessage: 'Question',
  },
  operatorLabel: {
    id: 'app.components.formBuilder.displayCondition.operatorLabel',
    defaultMessage: 'Condition',
  },
  answersLabel: {
    id: 'app.components.formBuilder.displayCondition.answersLabel',
    defaultMessage: 'Answers',
  },
  one_of: {
    id: 'app.components.formBuilder.displayCondition.operatorOneOf',
    defaultMessage: 'is one of',
  },
  none_of: {
    id: 'app.components.formBuilder.displayCondition.operatorNoneOf',
    defaultMessage: 'is answered, but not with',
  },
  contains_any: {
    id: 'app.components.formBuilder.displayCondition.operatorContainsAny',
    defaultMessage: 'includes any of',
  },
  contains_all: {
    id: 'app.components.formBuilder.displayCondition.operatorContainsAll',
    defaultMessage: 'includes all of',
  },
  present: {
    id: 'app.components.formBuilder.displayCondition.operatorPresent',
    defaultMessage: 'is answered',
  },
  absent: {
    id: 'app.components.formBuilder.displayCondition.operatorAbsent',
    defaultMessage: 'is not answered',
  },
  notEditable: {
    id: 'app.components.formBuilder.displayCondition.notEditable',
    defaultMessage:
      'This condition combines several answers and can only be removed here.',
  },
  hiddenQuestionNote: {
    id: 'app.components.formBuilder.displayCondition.hiddenQuestionNote',
    defaultMessage:
      'Respondents who don’t see the question never have to answer it, even when it’s required.',
  },
});
