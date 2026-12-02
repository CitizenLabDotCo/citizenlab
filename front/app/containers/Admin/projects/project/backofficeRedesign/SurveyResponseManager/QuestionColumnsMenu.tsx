import React from 'react';

import IconButton from 'design-system/IconButton';
import { MenuTrigger } from 'design-system/Menu';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import inputManagerMessages from '../InputManager/messages';
import OptionList from '../InputManager/OptionList';

interface Props {
  questions: IFlatCustomField[];
  columns: string[];
  onChange: (columns: string[]) => void;
}

// The input manager's columns menu lists fixed columns; a survey's columns are
// its questions, so they are picked here and kept in the form's order.
const QuestionColumnsMenu = ({ questions, columns, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();

  const toggleColumn = (key: string) => {
    const next = columns.includes(key)
      ? columns.filter((column) => column !== key)
      : [...columns, key];

    onChange(
      questions
        .map((question) => question.key)
        .filter((questionKey) => next.includes(questionKey))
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
        options={questions.map((question) => ({
          value: question.key,
          label: localize(question.title_multiloc),
        }))}
        selected={columns}
        onToggle={toggleColumn}
      />
    </MenuTrigger>
  );
};

export default QuestionColumnsMenu;
