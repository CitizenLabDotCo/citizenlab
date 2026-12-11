import React from 'react';

import { InlineTagGroup, Tag } from 'design-system/TagGroup';
import Text from 'design-system/Text';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import { IIdeaData } from 'api/ideas/types';

import useTagChips from '../useTagChips';

import styles from './IdeaTable.module.css';

const VISIBLE_TAGS = 2;

interface Props {
  label: string;
  idea: IIdeaData;
  // The Tags column holds the tags people set, Auto tags those AI set.
  source: 'people' | 'ai';
}

// One line of grey tags; the rest show as "+N".
const TagChips = ({ label, idea, source }: Props) => {
  const chips = useTagChips(idea).filter(
    (chip) => (chip.source === 'ai') === (source === 'ai')
  );
  const hidden = chips.slice(VISIBLE_TAGS);

  return (
    <span className={styles.tags}>
      <InlineTagGroup aria-label={label} className={styles.tagList}>
        {chips.slice(0, VISIBLE_TAGS).map((chip) => (
          <Tag key={chip.id} id={chip.id} variant="neutral">
            {chip.label}
          </Tag>
        ))}
      </InlineTagGroup>
      {hidden.length > 0 && (
        <span className={styles.more}>
          <TooltipMark label={hidden.map((chip) => chip.label).join(', ')}>
            <Text
              as="span"
              variant="small"
              tone="secondary"
            >{`+${hidden.length}`}</Text>
          </TooltipMark>
        </span>
      )}
    </span>
  );
};

export default TagChips;
