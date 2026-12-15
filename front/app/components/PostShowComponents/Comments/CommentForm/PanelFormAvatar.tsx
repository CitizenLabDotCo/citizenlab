import React from 'react';

import Avatar from 'design-system/Avatar';

import styles from '../commentsPanel.module.css';

interface Props {
  firstName: string | null | undefined;
}

// The initial of the person writing, next to the panel's reply box.
const PanelFormAvatar = ({ firstName }: Props) => {
  const initial = firstName?.charAt(0).toUpperCase();
  if (!initial) return null;

  return (
    <span className={styles.formAvatar}>
      <Avatar size={28} tone="muted" initials={initial} />
    </span>
  );
};

export default PanelFormAvatar;
