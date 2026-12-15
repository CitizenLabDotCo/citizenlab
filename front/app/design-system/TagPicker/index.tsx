import React, { ReactNode } from 'react';

import {
  Autocomplete,
  Button,
  Dialog,
  Key,
  Popover,
  Selection,
  useFilter,
} from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import ListBox from '../ListBox';
import SearchField from '../SearchField';
import surfaces from '../surfaces.module.css';

import messages from './messages';
import styles from './TagPicker.module.css';
import '../tokens.css';

type TagPickerProps<T extends { id: Key }> = {
  items: T[];
  // A ListBoxOption for each item.
  children: (item: T) => ReactNode;
  // Names the dialog and the list.
  'aria-label': string;
  selectedKeys: Set<Key>;
  onSelectionChange: (keys: Set<Key>) => void;
  // What the items are, for the search and the count (Figma Group picker).
  kind?: 'tags' | 'groups';
  // False keeps the list under its button, shorter and scrolling, so it never
  // covers the fields above it.
  shouldFlip?: boolean;
};

// Put it in a DialogTrigger after the TagAdd pill of a TagGroup.
const TagPicker = <T extends { id: Key }>({
  items,
  children,
  'aria-label': ariaLabel,
  selectedKeys,
  onSelectionChange,
  kind = 'tags',
  shouldFlip = true,
}: TagPickerProps<T>) => {
  const { formatMessage } = useIntl();
  const searchLabel = formatMessage(
    kind === 'groups' ? messages.searchGroups : messages.search
  );
  const { contains } = useFilter({ sensitivity: 'base' });

  // Select all (Ctrl+A) reports 'all'; the picker always works with the keys.
  const handleSelectionChange = (selection: Selection) => {
    onSelectionChange(
      selection === 'all'
        ? new Set(items.map((item) => item.id))
        : new Set(selection)
    );
  };

  return (
    <Popover
      placement="bottom start"
      offset={4}
      shouldFlip={shouldFlip}
      className={`${surfaces.dropdown} ${styles.popover}`}
    >
      <Dialog aria-label={ariaLabel} className={styles.dialog}>
        {({ close }) => (
          <>
            <Autocomplete filter={contains}>
              <SearchField
                aria-label={searchLabel}
                placeholder={searchLabel}
                size={36}
                autoFocus
              />
              <div className={styles.list}>
                <ListBox
                  items={items}
                  aria-label={ariaLabel}
                  selectionMode="multiple"
                  selectedKeys={selectedKeys}
                  onSelectionChange={handleSelectionChange}
                >
                  {children}
                </ListBox>
              </div>
            </Autocomplete>
            <div className={styles.footer}>
              <span className={styles.count}>
                {formatMessage(
                  kind === 'groups'
                    ? messages.selectedGroupsCount
                    : messages.selectedCount,
                  { count: selectedKeys.size }
                )}
              </span>
              <Button className={styles.done} onPress={close}>
                {formatMessage(messages.done)}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </Popover>
  );
};

export default TagPicker;
