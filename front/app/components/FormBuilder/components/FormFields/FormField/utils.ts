import { MessageDescriptor } from 'react-intl';
import { Multiloc } from 'typings';

import {
  IFlatCreateCustomField,
  IFlatCustomField,
} from 'api/custom_fields/types';

import { newFieldId } from 'components/FormBuilder/edit/state';
import { Conflict, LogicConflictType } from 'components/FormBuilder/edit/utils';

import { generateTempId } from 'utils/helperUtils';

import messages from './messages';

/**
 * Returns the appropriate message descriptor based on an array of conflicts for a page.
 * @param conflicts - Array of Conflict objects for the page
 * @returns The MessageDescriptor for the translated string
 */
export function getConflictMessageKey(
  conflicts: Conflict[] | undefined
): MessageDescriptor | undefined {
  const conflictTypes = new Set(
    (conflicts ?? []).map((conflict) => conflict.conflictType)
  );
  if (
    conflictTypes.has(LogicConflictType.MULTIPLE_GOTO_IN_MULTISELECT) &&
    conflictTypes.has(LogicConflictType.QUESTION_VS_PAGE_LOGIC) &&
    conflictTypes.has(LogicConflictType.INTER_QUESTION_CONFLICT)
  ) {
    return messages.multipleConflictTypes;
  }

  if (
    conflictTypes.has(LogicConflictType.MULTIPLE_GOTO_IN_MULTISELECT) &&
    conflictTypes.has(LogicConflictType.QUESTION_VS_PAGE_LOGIC)
  ) {
    return messages.multipleGotoInMultiSelectAndQuestionVsPageLogic;
  }

  if (
    conflictTypes.has(LogicConflictType.MULTIPLE_GOTO_IN_MULTISELECT) &&
    conflictTypes.has(LogicConflictType.INTER_QUESTION_CONFLICT)
  ) {
    return messages.multipleGotoInMultiSelectAndInterQuestionConflict;
  }

  if (
    conflictTypes.has(LogicConflictType.QUESTION_VS_PAGE_LOGIC) &&
    conflictTypes.has(LogicConflictType.INTER_QUESTION_CONFLICT)
  ) {
    return messages.questionVsPageLogicAndInterQuestionConflict;
  }

  // Individual conflict types
  if (conflictTypes.has(LogicConflictType.MULTIPLE_GOTO_IN_MULTISELECT)) {
    return messages.multipleGotoInMultiSelect;
  }

  if (conflictTypes.has(LogicConflictType.QUESTION_VS_PAGE_LOGIC)) {
    return messages.questionVsPageLogic;
  }

  if (conflictTypes.has(LogicConflictType.INTER_QUESTION_CONFLICT)) {
    return messages.interQuestionConflict;
  }

  // No conflicts found
  return undefined;
}

const addCopyNoun = (titleMultiloc: Multiloc, copyNoun: string) => {
  const copiedTitleMultiloc: Multiloc = {};
  Object.keys(titleMultiloc).forEach((locale) => {
    const title = titleMultiloc[locale];
    copiedTitleMultiloc[locale] = title !== '' ? `${title} (${copyNoun})` : '';
  });
  return copiedTitleMultiloc;
};

// New 'point' questions can no longer be created, so a copy turns one into
// the multipoint question that behaves the same.
const POINT_AS_MULTIPOINT: Partial<IFlatCreateCustomField> = {
  input_type: 'multipoint',
  select_count_enabled: true,
  maximum_select_count: 1,
  minimum_select_count: undefined,
};

// A new, unsaved question with the same settings. It starts without logic, and
// its options and statements are new too. The map config of a mapping question
// isn't copied here: duplicating it is a request.
export const buildFieldCopy = (
  field: IFlatCustomField,
  copyNoun: string
): IFlatCreateCustomField => {
  const {
    id: _id,
    logic: _logic,
    key: _key,
    code: _code,
    title_multiloc,
    options,
    matrix_statements,
    ...rest
  } = field;

  const copiedOptions = (options ?? []).map(
    ({ id: _optionId, temp_id: _optionTempId, ...option }) => ({
      ...option,
      temp_id: generateTempId(),
    })
  );
  const copiedStatements = (matrix_statements ?? []).map(
    ({ id: _statementId, ...statement }) => ({
      ...statement,
      temp_id: generateTempId(),
    })
  );

  return {
    ...rest,
    id: newFieldId(),
    logic: { rules: [] },
    title_multiloc: addCopyNoun(title_multiloc, copyNoun),
    ...(copiedOptions.length > 0 ? { options: copiedOptions } : {}),
    ...(copiedStatements.length > 0
      ? { matrix_statements: copiedStatements }
      : {}),
    ...(field.input_type === 'point' ? POINT_AS_MULTIPOINT : {}),
  };
};
