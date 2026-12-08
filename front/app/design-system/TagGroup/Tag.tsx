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
};

// Removable when the TagGroup has onRemove.
const Tag = ({ children, id, icon }: TagProps) => {
  const { formatMessage } = useIntl();

  return (
    <AriaTag id={id} textValue={children} className={styles.tag}>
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
