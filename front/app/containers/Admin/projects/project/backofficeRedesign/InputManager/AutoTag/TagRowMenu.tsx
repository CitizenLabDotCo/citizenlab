import React from 'react';

import IconButton from 'design-system/IconButton';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  inputTerm: string;
  // Adds the ticked rows, else the listed inputs. Project tags only.
  addInputs?: { count: number; onAdd: () => void };
  onRename: () => void;
  onDelete: () => void;
}

// What a manager can do with one tag.
const TagRowMenu = ({ inputTerm, addInputs, onRename, onDelete }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <MenuTrigger>
      <IconButton
        icon="more-horizontal-16"
        aria-label={formatMessage(messages.tagActions)}
      />
      <Menu aria-label={formatMessage(messages.tagActions)}>
        {addInputs && addInputs.count > 0 && (
          <MenuItem id="add" icon="plus-16" onAction={addInputs.onAdd}>
            {formatMessage(messages.addInputsToTag, {
              inputTerm,
              count: addInputs.count,
            })}
          </MenuItem>
        )}
        <MenuItem id="rename" icon="pencil-14" onAction={onRename}>
          {formatMessage(messages.renameTag)}
        </MenuItem>
        <MenuItem
          id="delete"
          icon="trash-2-16"
          variant="danger"
          onAction={onDelete}
        >
          {formatMessage(messages.deleteTag)}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};

export default TagRowMenu;
