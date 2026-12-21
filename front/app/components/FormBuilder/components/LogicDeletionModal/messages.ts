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
  scaleValueUsedInLogic: {
    id: 'app.components.formBuilder.logicDeletionModal.scaleValueUsedInLogic',
    defaultMessage:
      'Rules use answers above the new maximum. Lowering the maximum also deletes all rules that use them.',
  },
  confirmLowerMaximum: {
    id: 'app.components.formBuilder.logicDeletionModal.confirmLowerMaximum',
    defaultMessage: 'Are you sure you want to lower the maximum?',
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
  pageNextDeleted: {
    id: 'app.components.formBuilder.logicDeletionModal.pageNextDeleted',
    defaultMessage:
      "This page has a 'next page' rule. Deleting the page also deletes that rule.",
  },
  pageDisplayDeleted: {
    id: 'app.components.formBuilder.logicDeletionModal.pageDisplayDeleted',
    defaultMessage:
      'This page is shown or hidden by logic. Deleting the page also deletes that rule. Its questions will then show whenever the previous page shows.',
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
