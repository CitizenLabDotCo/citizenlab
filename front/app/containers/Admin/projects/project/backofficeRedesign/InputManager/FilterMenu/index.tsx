import React from 'react';

import IconButton from 'design-system/IconButton';
import Menu, {
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  SubmenuDialog,
  SubmenuTrigger,
} from 'design-system/Menu';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import OptionList from '../OptionList';
import useInputTermLabels from '../useInputTermLabels';

import { FilterCategory, FilterCategoryKey } from './useFilterCategories';

interface Props {
  categories: FilterCategory[];
  /** Words a count, e.g. "3 responses". By default in the phase's term. */
  formatCount?: (count: number) => string;
}

// The project's tags and the auto tags share one entry, "Tags", each with
// its own options.
const TAG_KEYS: FilterCategoryKey[] = ['tags', 'autoTags'];

const FilterMenu = ({ categories, formatCount }: Props) => {
  const { formatMessage } = useIntl();
  const { termCount } = useInputTermLabels();
  const hasActiveFilters = categories.some((category) => category.isActive);
  const listed = categories.filter((category) => category.inMenu !== false);
  const tagCategories = listed.filter((category) =>
    TAG_KEYS.includes(category.key)
  );
  const groupsTags =
    tagCategories.length === TAG_KEYS.length &&
    tagCategories.every((category) => !category.isSecondary);
  const main = listed.filter((category) => !category.isSecondary);
  const secondary = listed.filter((category) => category.isSecondary);

  // In the Tags group, the options open on the side the group opened to, so
  // they never cover the first menu.
  const submenu = (category: FilterCategory, inGroup = false) => {
    // Greyed out, without a chevron: its tooltip says how to turn it on.
    if (category.disabledReason) {
      return (
        <MenuItem
          key={category.key}
          id={category.key}
          icon={category.icon}
          disabledReason={category.disabledReason}
          data-cy={`e2e-manage-filter-${category.key}`}
        >
          {category.label}
        </MenuItem>
      );
    }

    const item = (
      <MenuItem
        id={category.key}
        icon={category.icon}
        data-cy={`e2e-manage-filter-${category.key}`}
      >
        {category.label}
      </MenuItem>
    );

    if (category.content) {
      return (
        <SubmenuTrigger key={category.key}>
          {item}
          <SubmenuDialog aria-label={category.label}>
            {category.content}
          </SubmenuDialog>
        </SubmenuTrigger>
      );
    }

    return (
      <SubmenuTrigger key={category.key}>
        {item}
        <OptionList
          aria-label={category.label}
          options={category.options}
          selected={category.selected}
          onToggle={category.toggle}
          selectionMode={category.multiple ? 'multiple' : 'single'}
          emptyLabel={category.emptyLabel}
          search={category.search}
          formatCount={formatCount ?? termCount}
          placement={inGroup ? 'parent side' : undefined}
        />
      </SubmenuTrigger>
    );
  };

  const tagsLabel = formatMessage(messages.filterTags);
  const tagsGroup = (
    <SubmenuTrigger key="tagsGroup">
      <MenuItem id="tagsGroup" icon="tag-16">
        {tagsLabel}
      </MenuItem>
      <Menu aria-label={tagsLabel}>
        {tagCategories.map((category) => submenu(category, true))}
      </Menu>
    </SubmenuTrigger>
  );

  // The group takes the place of the project's tags.
  const mainItems = main.flatMap((category) => {
    if (!groupsTags || !TAG_KEYS.includes(category.key)) {
      return [submenu(category)];
    }
    return category.key === TAG_KEYS[0] ? [tagsGroup] : [];
  });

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
        {mainItems}
        {secondary.length > 0 && <MenuSeparator />}
        {secondary.map((category) => submenu(category))}
      </Menu>
    </MenuTrigger>
  );
};

export default FilterMenu;
