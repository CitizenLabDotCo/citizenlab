import React from 'react';

import styles from './ComposerNote.module.css';
import '../tokens.css';

type Props = {
  // Says how to make sending possible, not only why it is not.
  children: string;
  // Lets the message box point at the note with aria-describedby.
  id?: string;
};

// One line under a chat's message box, shown only while nothing can be sent.
const ComposerNote = ({ children, id }: Props) => (
  <p className={styles.note} id={id}>
    {children}
  </p>
);

export default ComposerNote;
