import React from 'react';

import Button from 'design-system/Button';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { NextScope, Scope } from './scope';

export interface ScopeCounts {
  listed: number | undefined;
  all: number | undefined;
  selected: number;
  // The inputs of the chat's last question.
  chat: number | undefined;
}

interface Props {
  scope: NextScope;
  counts: ScopeCounts;
  isFiltered: boolean;
  phaseTitle: string;
  countLabel: (count: number) => string;
  onPick: (scope: Scope) => void;
}

// The chip in the message box that says, and changes, what AI reads.
const ScopeMenu = ({
  scope,
  counts,
  isFiltered,
  phaseTitle,
  countLabel,
  onPick,
}: Props) => {
  const { formatMessage } = useIntl();
  const label = (count: number | undefined) =>
    count === undefined ? '…' : countLabel(count);

  const chipLabels: Record<NextScope, string> = {
    list: isFiltered
      ? formatMessage(messages.scopeChipFiltered2, {
          count: counts.listed ?? '…',
          countLabel: label(counts.all),
        })
      : formatMessage(messages.scopeChipList, {
          countLabel: label(counts.listed),
        }),
    all: formatMessage(messages.scopeChipList, {
      countLabel: label(counts.all),
    }),
    selected: formatMessage(messages.scopeChipSelected, {
      countLabel: label(counts.selected),
    }),
    chat: formatMessage(messages.scopeChipChat, {
      countLabel: label(counts.chat),
    }),
  };

  return (
    <MenuTrigger>
      <Button variant="quietSubtle" size={28} icon="list-14" hasMenu>
        {`${chipLabels[scope]} · ${phaseTitle}`}
      </Button>
      <Menu
        aria-label={formatMessage(messages.changeScope)}
        selectionMode="single"
        selectedKeys={new Set(scope === 'chat' ? [] : [scope])}
        onAction={(key) => {
          if (key === 'selected' || key === 'list' || key === 'all') {
            onPick(key);
          }
        }}
      >
        <MenuItem
          id="selected"
          description={formatMessage(messages.scopeSelectedDescription)}
          disabledReason={
            counts.selected === 0
              ? formatMessage(messages.scopeSelectedDisabled)
              : undefined
          }
        >
          {formatMessage(messages.scopeSelected, {
            countLabel: label(counts.selected),
          })}
        </MenuItem>
        <MenuItem
          id="list"
          description={formatMessage(messages.scopeListDescription)}
        >
          {formatMessage(messages.scopeList, {
            countLabel: label(counts.listed),
          })}
        </MenuItem>
        <MenuItem
          id="all"
          description={formatMessage(messages.scopeAllDescription)}
        >
          {formatMessage(messages.scopeAll2, {
            countLabel: label(counts.all),
          })}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};

export default ScopeMenu;
