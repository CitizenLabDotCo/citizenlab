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
  // With the full set of tools: the picker and the count take a row of their
  // own above the tools, so a narrow editor never wraps between them.
  stacked?: boolean;
};

const RichTextToolbar = ({
  children,
  'aria-label': ariaLabel,
  start,
  end,
  stacked,
}: RichTextToolbarProps) => {
  const isStacked = !!stacked && !!(start || end);

  return (
    <Toolbar
      className={styles.toolbar}
      aria-label={ariaLabel}
      data-with-start={start && !isStacked ? true : undefined}
      data-stacked={isStacked || undefined}
    >
      {isStacked ? (
        <>
          <div className={styles.languageRow}>
            {start}
            {end && <div className={styles.languageEnd}>{end}</div>}
          </div>
          <div className={styles.stackedTools}>{children}</div>
        </>
      ) : start || end ? (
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
};

export { default as RichTextToolbarButton } from './RichTextToolbarButton';

export default RichTextToolbar;
