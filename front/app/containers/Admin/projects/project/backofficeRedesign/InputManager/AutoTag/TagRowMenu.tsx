import React from 'react';

import IconButton from 'design-system/IconButton';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  // The ticked rows, else the listed inputs.
  addCount: number;
  inputTerm: string;
  isInternal: boolean;
  onAddInputs: () => void;
  onRename: () => void;
  onToggleVisibility: () => void;
  onDelete: () => void;
}

// What a manager can do with one tag.
const TagRowMenu = ({
  addCount,
  inputTerm,
  isInternal,
  onAddInputs,
  onRename,
  onToggleVisibility,
  onDelete,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <MenuTrigger>
      <IconButton
        icon="more-horizontal-16"
        aria-label={formatMessage(messages.tagActions)}
      />
      <Menu aria-label={formatMessage(messages.tagActions)}>
        {addCount > 0 && (
          <MenuItem id="add" icon="plus-16" onAction={onAddInputs}>
            {formatMessage(messages.addInputsToTag, {
              inputTerm,
              count: addCount,
            })}
          </MenuItem>
        )}
        <MenuItem id="rename" icon="pencil-14" onAction={onRename}>
          {formatMessage(messages.renameTag)}
        </MenuItem>
        <MenuItem
          id="visibility"
          icon={isInternal ? 'eye-16' : 'eye-off-16'}
          onAction={onToggleVisibility}
        >
          {formatMessage(
            isInternal ? messages.showToResidents : messages.hideFromResidents
          )}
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
