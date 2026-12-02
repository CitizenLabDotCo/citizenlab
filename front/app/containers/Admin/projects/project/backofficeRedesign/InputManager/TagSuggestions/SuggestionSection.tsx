import React from 'react';

import {
  groupState,
  isKept,
  LabeledGroup,
  Selection,
  toggleGroup,
  toggleInput,
} from './selection';
import SuggestionGroup from './SuggestionGroup';
import styles from './TagSuggestions.module.css';
import 'design-system/tokens.css';

interface Props {
  title: string;
  note?: string;
  groups: LabeledGroup[];
  selection: Selection;
  inputTitles: Record<string, string>;
  countLabel: (count: number) => string;
  onChange: (selection: Selection) => void;
}

// The suggested tags of one kind: the project's tags, or new ones.
const SuggestionSection = ({
  title,
  note,
  groups,
  selection,
  inputTitles,
  countLabel,
  onChange,
}: Props) => {
  if (groups.length === 0) return null;

  return (
    <section>
      <h3 className={styles.sectionTitle}>{title}</h3>
      {note && <p className={styles.text}>{note}</p>}
      {groups.map(({ group, label }) => (
        <SuggestionGroup
          key={group.topic_id ?? group.name}
          label={label}
          group={group}
          state={groupState(selection, group)}
          isKept={(inputId) => isKept(selection, group, inputId)}
          inputTitles={inputTitles}
          countLabel={countLabel}
          onToggleGroup={(isSelected) =>
            onChange(toggleGroup(selection, group, isSelected))
          }
          onToggleInput={(inputId, isSelected) =>
            onChange(toggleInput(selection, group, inputId, isSelected))
          }
        />
      ))}
    </section>
  );
};

export default SuggestionSection;
