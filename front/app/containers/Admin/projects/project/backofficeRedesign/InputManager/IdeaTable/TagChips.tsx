import React from 'react';

import { InlineTagGroup, Tag } from 'design-system/TagGroup';
import Text from 'design-system/Text';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import styles from './IdeaTable.module.css';

const VISIBLE_TAGS = 2;

interface Props {
  label: string;
  labels: string[];
}

// One line of grey tags; the rest show as "+N".
const TagChips = ({ label, labels }: Props) => {
  const hidden = labels.slice(VISIBLE_TAGS);

  return (
    <span className={styles.tags}>
      <InlineTagGroup aria-label={label} className={styles.tagList}>
        {labels.slice(0, VISIBLE_TAGS).map((tag) => (
          <Tag key={tag} id={tag} variant="neutral">
            {tag}
          </Tag>
        ))}
      </InlineTagGroup>
      {hidden.length > 0 && (
        <span className={styles.more}>
          <TooltipMark label={hidden.join(', ')}>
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
