import React from 'react';

import Button from 'design-system/Button';
import { IconName } from 'design-system/Icon';
import { MenuTrigger } from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import OptionList, { Option } from '../InputManager/OptionList';

import messages from './messages';

interface Props {
  label: string;
  icon: IconName;
  tagOptions: Option[];
  onSelect: (tag: Option) => void;
}

// A button that opens the project's tags, to add or remove one on the selection.
const BatchTagMenu = ({ label, icon, tagOptions, onSelect }: Props) => {
  const { formatMessage } = useIntl();

  if (tagOptions.length === 0) {
    return (
      <Button
        size={28}
        isCompact
        icon={icon}
        disabledReason={formatMessage(messages.noProjectTags)}
      >
        {label}
      </Button>
    );
  }

  return (
    <MenuTrigger>
      <Button size={28} isCompact icon={icon}>
        {label}
      </Button>
      <OptionList
        aria-label={label}
        options={tagOptions}
        selected={[]}
        selectionMode="single"
        onToggle={(value) => {
          const tag = tagOptions.find((option) => option.value === value);
          if (tag) onSelect(tag);
        }}
      />
    </MenuTrigger>
  );
};

export default BatchTagMenu;
