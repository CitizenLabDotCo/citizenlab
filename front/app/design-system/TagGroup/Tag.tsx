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
  // `neutral`: a small grey chip, as in a list's tag column.
  // `outlined`: a white chip with a grey edge, as in a side panel's tag rows.
  variant?: 'selected' | 'neutral' | 'outlined';
};

// Removable when the TagGroup has onRemove.
const Tag = ({
  children,
  id,
  icon,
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
          {icon && <Icon name={icon} className={styles.icon} />}
          <span className={styles.label} title={children}>
            {children}
          </span>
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
