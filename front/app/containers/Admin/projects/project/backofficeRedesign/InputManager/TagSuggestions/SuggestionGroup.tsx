import React from 'react';

import Checkbox from 'design-system/Checkbox';
import ExpandableRow from 'design-system/ExpandableRow';

import { TagSuggestionGroup } from 'api/tag_suggestion_runs/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { GroupState } from './selection';
import styles from './TagSuggestions.module.css';
import 'design-system/tokens.css';

interface Props {
  label: string;
  group: TagSuggestionGroup;
  state: GroupState;
  isKept: (inputId: string) => boolean;
  inputTitles: Record<string, string>;
  countLabel: (count: number) => string;
  onToggleGroup: (isSelected: boolean) => void;
  onToggleInput: (inputId: string, isSelected: boolean) => void;
}

// One suggested tag: ticked for all its inputs at once, or opened to untick some.
const SuggestionGroup = ({
  label,
  group,
  state,
  isKept,
  inputTitles,
  countLabel,
  onToggleGroup,
  onToggleInput,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <div className={styles.group}>
      <div className={styles.groupBox}>
        <Checkbox
          aria-label={formatMessage(messages.keepTag, { tag: label })}
          isSelected={state === 'all'}
          isIndeterminate={state === 'some'}
          onChange={onToggleGroup}
        />
      </div>
      <div className={styles.groupRow}>
        <ExpandableRow
          title={label}
          summary={countLabel(group.input_ids.length)}
        >
          <ul className={styles.inputs}>
            {group.input_ids.map((inputId) => (
              <li key={inputId}>
                <Checkbox
                  isSelected={isKept(inputId)}
                  onChange={(isSelected) => onToggleInput(inputId, isSelected)}
                >
                  {inputTitles[inputId] || formatMessage(messages.untitled)}
                </Checkbox>
              </li>
            ))}
          </ul>
        </ExpandableRow>
      </div>
    </div>
  );
};

export default SuggestionGroup;
