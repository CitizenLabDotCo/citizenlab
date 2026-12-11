import React from 'react';

import IconButton from 'design-system/IconButton';
import Menu, {
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  SubmenuTrigger,
} from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import OptionList from '../OptionList';
import useInputTermLabels from '../useInputTermLabels';

import { FilterCategory } from './useFilterCategories';

interface Props {
  categories: FilterCategory[];
}

const FilterMenu = ({ categories }: Props) => {
  const { formatMessage } = useIntl();
  const { termCount } = useInputTermLabels();
  const hasActiveFilters = categories.some((category) => category.isActive);
  const listed = categories.filter((category) => category.inMenu !== false);
  const main = listed.filter((category) => !category.isSecondary);
  const secondary = listed.filter((category) => category.isSecondary);

  const submenu = (category: FilterCategory) => (
    <SubmenuTrigger key={category.key}>
      <MenuItem
        id={category.key}
        icon={category.icon}
        data-cy={`e2e-manage-filter-${category.key}`}
      >
        {category.label}
      </MenuItem>
      <OptionList
        aria-label={category.label}
        options={category.options}
        selected={category.selected}
        onToggle={category.toggle}
        selectionMode={category.multiple ? 'multiple' : 'single'}
        emptyLabel={category.emptyLabel}
        search={category.search}
        formatCount={termCount}
      />
    </SubmenuTrigger>
  );

  return (
    <MenuTrigger>
      <IconButton
        variant="bordered"
        size={32}
        icon="list-filter-16"
        aria-label={formatMessage(messages.filter)}
        isSelected={hasActiveFilters}
      />
      <Menu
        aria-label={formatMessage(messages.filter)}
        placement="bottom end"
        width={220}
      >
        {main.map(submenu)}
        {secondary.length > 0 && <MenuSeparator />}
        {secondary.map(submenu)}
      </Menu>
    </MenuTrigger>
  );
};

export default FilterMenu;
