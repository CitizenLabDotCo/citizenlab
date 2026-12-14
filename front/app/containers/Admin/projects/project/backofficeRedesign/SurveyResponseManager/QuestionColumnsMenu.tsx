import React from 'react';

import IconButton from 'design-system/IconButton';
import { MenuTrigger } from 'design-system/Menu';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import {
  AI_ATTRIBUTE_LABELS,
  AiAttributeColumn,
} from '../InputManager/aiAttributes';
import autoTagMessages from '../InputManager/AutoTag/messages';
import inputManagerMessages from '../InputManager/messages';
import OptionList from '../InputManager/OptionList';

import { TAG_COLUMNS } from './tagColumns';

interface Props {
  questions: IFlatCustomField[];
  /** What Auto-tag found out, offered before the questions, after the tags. */
  attributeColumns: AiAttributeColumn[];
  columns: string[];
  onChange: (columns: string[]) => void;
}

// The input manager's columns menu lists fixed columns; a survey's columns are
// its tags and its questions, so they are picked here and kept in the form's
// order.
const QuestionColumnsMenu = ({
  questions,
  attributeColumns,
  columns,
  onChange,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();

  const toggleColumn = (key: string) => {
    const next = columns.includes(key)
      ? columns.filter((column) => column !== key)
      : [...columns, key];

    onChange(
      [
        ...TAG_COLUMNS,
        ...attributeColumns,
        ...questions.map((question) => question.key),
      ].filter((columnKey) => next.includes(columnKey))
    );
  };

  return (
    <MenuTrigger>
      <IconButton
        icon="plus-16"
        aria-label={formatMessage(inputManagerMessages.addColumns)}
      />
      <OptionList
        aria-label={formatMessage(inputManagerMessages.addColumns)}
        options={[
          {
            value: 'autoTags',
            label: formatMessage(autoTagMessages.autoTags),
          },
          {
            value: 'tags',
            label: formatMessage(inputManagerMessages.tagsColumn),
          },
          ...attributeColumns.map((column) => ({
            value: column,
            label: formatMessage(AI_ATTRIBUTE_LABELS[column]),
          })),
          ...questions.map((question) => ({
            value: question.key,
            label: localize(question.title_multiloc),
          })),
        ]}
        selected={columns}
        onToggle={toggleColumn}
      />
    </MenuTrigger>
  );
};

export default QuestionColumnsMenu;
