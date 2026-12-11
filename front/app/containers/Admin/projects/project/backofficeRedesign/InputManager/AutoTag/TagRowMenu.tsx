import React from 'react';

import IconButton from 'design-system/IconButton';
import Menu, {
  MenuItem,
  MenuTrigger,
  SubmenuTrigger,
} from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  // The ticked rows, else the listed inputs.
  addCount: number;
  inputTerm: string;
  isInternal: boolean;
  // The tags this one can merge into. Left out when it has subtags.
  mergeTargets: { id: string; name: string }[] | undefined;
  onAddInputs: () => void;
  onRename: () => void;
  onToggleVisibility: () => void;
  onMerge: (intoId: string) => void;
  onDelete: () => void;
}

// What a manager can do with one tag.
const TagRowMenu = ({
  addCount,
  inputTerm,
  isInternal,
  mergeTargets,
  onAddInputs,
  onRename,
  onToggleVisibility,
  onMerge,
  onDelete,
}: Props) => {
  const { formatMessage } = useIntl();
  const mergeLabel = formatMessage(messages.mergeTag);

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
        {mergeTargets ? (
          <SubmenuTrigger>
            <MenuItem id="merge" icon="copy-16">
              {mergeLabel}
            </MenuItem>
            <Menu aria-label={mergeLabel}>
              {mergeTargets.map((target) => (
                <MenuItem
                  key={target.id}
                  id={target.id}
                  onAction={() => onMerge(target.id)}
                >
                  {target.name}
                </MenuItem>
              ))}
            </Menu>
          </SubmenuTrigger>
        ) : (
          <MenuItem
            id="merge"
            icon="copy-16"
            disabledReason={formatMessage(messages.mergeHasSubtags)}
          >
            {mergeLabel}
          </MenuItem>
        )}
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
