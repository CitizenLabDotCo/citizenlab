import React from 'react';

import InlineStatus from 'design-system/InlineStatus';
import TagFilterRow from 'design-system/TagFilterRow';

import { IAutoTagData } from 'api/phase_auto_tags/types';

import { useIntl } from 'utils/cl-intl';

import { ManagerFilters, SetFilters } from '../useManagerParams';
import { toggled } from '../utils';

import styles from './AutoTag.module.css';
import messages from './messages';
import TagRowMenu from './TagRowMenu';
import { PendingDelete } from './usePendingTagDelete';

interface Props {
  // The tags of the phase's main analysis.
  tags: IAutoTagData[];
  // Inputs of the phase per auto tag.
  counts: Record<string, number> | undefined;
  inputTerm: string;
  filters: ManagerFilters;
  setFilters: SetFilters;
  onRename: (tag: IAutoTagData) => void;
  onDelete: (tag: PendingDelete) => void;
  pendingDelete: PendingDelete | null;
  onUndoDelete: () => void;
}

/**
 * The auto tags in the open Tags card, most used first. A row filters the
 * list by it, in step with the Auto tags filter.
 */
const AutoTagList = ({
  tags,
  counts,
  inputTerm,
  filters,
  setFilters,
  onRename,
  onDelete,
  pendingDelete,
  onUndoDelete,
}: Props) => {
  const { formatMessage } = useIntl();
  const label = formatMessage(messages.autoTags);

  const selected = filters.autoTags;
  const countOf = (tag: IAutoTagData) => counts?.[tag.id] ?? 0;
  const sorted = [...tags].sort((a, b) => countOf(b) - countOf(a));
  const largest = Math.max(1, ...sorted.map(countOf));

  return (
    <div className={styles.autoTags}>
      <p className={styles.listHeading}>{label}</p>
      <div className={styles.tagRows} role="group" aria-label={label}>
        {sorted.map((tag) => {
          const { name } = tag.attributes;

          if (pendingDelete?.id === tag.id) {
            return (
              <div key={tag.id} className={styles.deletedRow}>
                <InlineStatus
                  message={formatMessage(messages.tagDeleted, { tag: name })}
                  action={{
                    label: formatMessage(messages.undo),
                    onPress: onUndoDelete,
                  }}
                />
              </div>
            );
          }

          const isSelected = selected.includes(tag.id);
          const isCurrent = isSelected && selected.length === 1;
          return (
            <TagFilterRow
              key={tag.id}
              label={name}
              count={countOf(tag)}
              share={countOf(tag) / largest}
              isCurrent={isCurrent}
              onPress={() =>
                setFilters({ autoTags: isCurrent ? [] : [tag.id] })
              }
              filterCheck={{
                isSelected,
                label: formatMessage(messages.addTagToFilter, { tag: name }),
                onChange: () =>
                  setFilters({ autoTags: toggled(selected, tag.id) }),
              }}
              actions={
                <TagRowMenu
                  inputTerm={inputTerm}
                  onRename={() => onRename(tag)}
                  onDelete={() => onDelete({ id: tag.id, name })}
                />
              }
            />
          );
        })}
      </div>
    </div>
  );
};

export default AutoTagList;
