import React from 'react';

import { InlineTagGroup, Tag } from 'design-system/TagGroup';
import Text from 'design-system/Text';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import { IIdeaData } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import useTagChips from '../useTagChips';

import styles from './IdeaTable.module.css';

const VISIBLE_TAGS = 2;

interface Props {
  label: string;
  idea: IIdeaData;
}

// One line of tags: a person or the assistant's star says who set each, and a
// lock marks the internal ones. The rest show as "+N".
const TagChips = ({ label, idea }: Props) => {
  const { formatMessage } = useIntl();
  const chips = useTagChips(idea);
  const hidden = chips.slice(VISIBLE_TAGS);

  return (
    <span className={styles.tags}>
      <InlineTagGroup aria-label={label} className={styles.tagList}>
        {chips.slice(0, VISIBLE_TAGS).map((chip) => (
          <Tag
            key={chip.id}
            id={chip.id}
            icon={chip.source === 'ai' ? 'sparkle-16' : 'user-16'}
            iconTone={chip.source === 'ai' ? 'ai' : undefined}
            endIcon={
              chip.internal
                ? {
                    name: 'lock-16',
                    label: formatMessage(messages.internalTagMark),
                  }
                : undefined
            }
          >
            {chip.label}
          </Tag>
        ))}
      </InlineTagGroup>
      {hidden.length > 0 && (
        <span className={styles.more}>
          <TooltipMark label={hidden.map((chip) => chip.label).join(', ')}>
            <Text
              as="span"
              variant="ui"
              tone="secondary"
            >{`+${hidden.length}`}</Text>
          </TooltipMark>
        </span>
      )}
    </span>
  );
};

export default TagChips;
