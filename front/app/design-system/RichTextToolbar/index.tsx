import React, { ReactNode } from 'react';

import { Toolbar } from 'react-aria-components';

import styles from './RichTextToolbar.module.css';
import '../tokens.css';

type RichTextToolbarProps = {
  // RichTextToolbarButton items.
  children: ReactNode;
  'aria-label': string;
  // Before the tools, full height, e.g. the language picker of a translated editor.
  start?: ReactNode;
  // Pushed to the right end, e.g. the count of languages done.
  end?: ReactNode;
};

const RichTextToolbar = ({
  children,
  'aria-label': ariaLabel,
  start,
  end,
}: RichTextToolbarProps) => (
  <Toolbar
    className={styles.toolbar}
    aria-label={ariaLabel}
    data-with-start={start ? true : undefined}
  >
    {start || end ? (
      <>
        {start}
        <div className={styles.tools}>{children}</div>
        {end}
      </>
    ) : (
      children
    )}
  </Toolbar>
);

export { default as RichTextToolbarButton } from './RichTextToolbarButton';

export default RichTextToolbar;
