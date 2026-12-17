import { defineMessages } from 'react-intl';

export default defineMessages({
  confirmDeletion: {
    id: 'app.components.formBuilder.logicDeletionModal.confirmDeletion',
    defaultMessage: 'Confirm deletion',
  },
  questionUsedInLogic: {
    id: 'app.components.formBuilder.logicDeletionModal.questionUsedInLogic',
    defaultMessage:
      'This question is used in logic. Deleting it also deletes all rules that use it.',
  },
  optionUsedInLogic: {
    id: 'app.components.formBuilder.logicDeletionModal.optionUsedInLogic',
    defaultMessage:
      'This answer option is used in logic. Deleting it also deletes all rules that use it.',
  },
  statementUsedInLogic: {
    id: 'app.components.formBuilder.logicDeletionModal.statementUsedInLogic',
    defaultMessage:
      'This statement is used in logic. Deleting it also deletes all rules that use it.',
  },
  rulesGoToPage: {
    id: 'app.components.formBuilder.logicDeletionModal.rulesGoToPage',
    defaultMessage:
      'Some rules go to this page. Deleting it also deletes those rules.',
  },
  rulesMoveToPreviousPage: {
    id: 'app.components.formBuilder.logicDeletionModal.rulesMoveToPreviousPage',
    defaultMessage:
      'This page has logic. Its questions and all their rules will move to the previous page.',
  },
  rulesMoveToNextPage: {
    id: 'app.components.formBuilder.logicDeletionModal.rulesMoveToNextPage',
    defaultMessage:
      'This page has logic. Its questions and all their rules will move to the next page.',
  },
  confirmQuestion: {
    id: 'app.components.formBuilder.logicDeletionModal.confirmQuestion',
    defaultMessage: 'Are you sure you want to delete it?',
  },
  cancel: {
    id: 'app.components.formBuilder.logicDeletionModal.cancel',
    defaultMessage: 'Cancel',
  },
  delete: {
    id: 'app.components.formBuilder.logicDeletionModal.delete',
    defaultMessage: 'Delete',
  },
});
