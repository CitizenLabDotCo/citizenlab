import React, { ReactNode } from 'react';

import {
  Box,
  Button,
  IconButton,
  Label,
  Text,
  colors,
} from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import SortableList from 'components/admin/ResourceList/SortableList';
import SortableRow from 'components/admin/ResourceList/SortableRow';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

// Lines the row's fields up with the drag handle, as the custom pages list does.
const Row = styled(SortableRow)`
  & > div > div {
    padding: 0px !important;
    align-items: flex-start !important;

    & > div:nth-child(2) {
      margin-left: 8px;
      margin-top: 16px;
    }
  }
`;

type ListItem = { id: string };

interface Props<T extends ListItem> {
  // Unique on the page: the rows' buttons are found by it to move focus.
  id: string;
  label: string;
  items: T[];
  min: number;
  max: number;
  // How a row is named, such as "Pair 2".
  itemLabel: (index: number) => string;
  // Leave both out for a list of a fixed length, which can only be reordered.
  addLabel?: string;
  newItem?: () => T;
  onChange: (items: T[]) => void;
  renderItem: (item: T, update: (changed: T) => void) => ReactNode;
}

// A themed widget's list, as the builder's other lists: drag a row by its handle to reorder
// it, remove it with its button, add one at the end, within the widget's minimum and maximum.
const ListSetting = <T extends ListItem>({
  id,
  label,
  items,
  min,
  max,
  itemLabel,
  addLabel,
  newItem,
  onChange,
  renderItem,
}: Props<T>) => {
  const { formatMessage } = useIntl();
  const removeButtonId = (item: T) => `${id}-remove-${item.id}`;
  const addButtonId = `${id}-add`;

  const count = items.length;
  const atMax = count >= max;
  const atMin = count <= min;
  const fixed = !newItem;

  const reorder = (draggedId: string, targetIndex: number) => {
    const dragged = items.find((item) => item.id === draggedId);
    if (!dragged) return;

    const others = items.filter((item) => item.id !== draggedId);
    onChange([
      ...others.slice(0, targetIndex),
      dragged,
      ...others.slice(targetIndex),
    ]);
  };

  // The list redraws without the row, so focus goes to the next row's remove button, or
  // the add button, once it has.
  const remove = (item: T, index: number) => {
    const next =
      items.find((_, other) => other === index + 1) ??
      items.find((_, other) => other === index - 1);
    onChange(items.filter((other) => other.id !== item.id));
    const focusId = next ? removeButtonId(next) : addButtonId;
    window.requestAnimationFrame(() =>
      document.getElementById(focusId)?.focus()
    );
  };

  const itemById = new Map(items.map((item) => [item.id, item]));
  const sortable = items.map((item, index) => ({
    id: item.id,
    attributes: { ordering: index },
  }));

  return (
    <Box role="group" aria-labelledby={`${id}-label`}>
      <Label id={`${id}-label`}>{label}</Label>
      {/* Remounted when a row is added or removed, which resets the drag state. */}
      <SortableList items={sortable} onReorder={reorder} key={count}>
        {({ itemsList, handleDragRow, handleDropRow }) => (
          <>
            {itemsList.map((row, index) => {
              const item = itemById.get(row.id);
              if (!item) return null;

              return (
                <Row
                  key={item.id}
                  id={item.id}
                  index={index}
                  moveRow={handleDragRow}
                  dropRow={handleDropRow}
                  dragByHandle
                  disableNestedStyles
                >
                  <Box
                    w="100%"
                    display="flex"
                    flexDirection="column"
                    gap="16px"
                    pb="20px"
                  >
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      gap="8px"
                    >
                      <Text m="0" fontWeight="bold">
                        {itemLabel(index)}
                      </Text>
                      {!fixed && (
                        <IconButton
                          id={removeButtonId(item)}
                          iconName="close"
                          onClick={() => remove(item, index)}
                          disabled={atMin}
                          iconColor={colors.textSecondary}
                          iconColorOnHover={colors.black}
                          a11y_buttonActionMessage={formatMessage(
                            messages.removeItem,
                            { item: itemLabel(index) }
                          )}
                        />
                      )}
                    </Box>
                    {renderItem(item, (changed) =>
                      onChange(
                        items.map((other) =>
                          other.id === item.id ? changed : other
                        )
                      )
                    )}
                  </Box>
                </Row>
              );
            })}
          </>
        )}
      </SortableList>
      {!fixed && (
        <>
          <Button
            id={addButtonId}
            buttonStyle="secondary-outlined"
            icon="plus"
            mt="12px"
            disabled={atMax}
            onClick={() => onChange([...items, newItem()])}
          >
            {addLabel}
          </Button>
          <Text
            m="0"
            mt="8px"
            fontSize="s"
            color="textSecondary"
            aria-live="polite"
          >
            {formatMessage(messages.listCount, { count, max })}
            {atMax && ` ${formatMessage(messages.listAtMax)}`}
            {atMin && ` ${formatMessage(messages.listAtMin, { min })}`}
          </Text>
        </>
      )}
    </Box>
  );
};

export default ListSetting;
