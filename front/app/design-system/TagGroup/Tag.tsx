import React from 'react';

import { Button, Key, Tag as AriaTag } from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import Icon, { IconName } from '../Icon';

import messages from './messages';
import styles from './TagGroup.module.css';
import '../tokens.css';

type TagProps = {
  children: string;
  id?: Key;
  // Before the text, e.g. a sparkle on a tag AI added.
  icon?: IconName;
  // `ai`: the icon in the assistant's ink, for something AI did.
  iconTone?: 'ai';
  // After the text, with what it means, e.g. a lock on an internal tag.
  endIcon?: { name: IconName; label: string };
  // `neutral`: a small grey chip, as in a list's tag column.
  // `outlined`: a white chip with a grey edge, as in a side panel's tag rows.
  variant?: 'selected' | 'neutral' | 'outlined';
};

// Removable when the TagGroup has onRemove.
const Tag = ({
  children,
  id,
  icon,
  iconTone,
  endIcon,
  variant = 'selected',
}: TagProps) => {
  const { formatMessage } = useIntl();

  return (
    <AriaTag
      id={id}
      textValue={children}
      className={
        variant === 'selected' ? styles.tag : `${styles.tag} ${styles[variant]}`
      }
    >
      {({ allowsRemoving }) => (
        <>
          {icon && (
            <Icon
              name={icon}
              className={iconTone === 'ai' ? styles.aiIcon : styles.icon}
            />
          )}
          <span className={styles.label} title={children}>
            {children}
          </span>
          {endIcon && (
            <Icon
              name={endIcon.name}
              className={styles.icon}
              aria-label={endIcon.label}
            />
          )}
          {allowsRemoving && (
            <Button
              slot="remove"
              className={styles.remove}
              aria-label={formatMessage(messages.remove)}
            >
              <Icon name="x-14" />
            </Button>
          )}
        </>
      )}
    </AriaTag>
  );
};

export default Tag;
