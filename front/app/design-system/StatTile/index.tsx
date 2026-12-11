import React, { ReactNode } from 'react';

import { Focusable } from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import Tooltip from '../Tooltip';

import messages from './messages';
import styles from './StatTile.module.css';
import '../tokens.css';

type StatTileProps = {
  // Strings, so a tile with a tooltip can name itself for screen readers.
  label: string;
  value: string;
  // What the figure counts. The whole tile opens it, on hover and on focus.
  tooltip?: ReactNode;
};

const StatTile = ({ label, value, tooltip }: StatTileProps) => {
  const { formatMessage } = useIntl();

  const content = (
    <>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
    </>
  );

  if (!tooltip) {
    return <div className={styles.tile}>{content}</div>;
  }

  // A focusable element needs a role. Image reads as one item, and screen
  // readers announce its tooltip as the description.
  return (
    <Tooltip content={tooltip}>
      <Focusable>
        <div
          role="img"
          aria-label={formatMessage(messages.tileLabel, { label, value })}
          className={`${styles.tile} ${styles.hinted}`}
          tabIndex={0}
        >
          {content}
        </div>
      </Focusable>
    </Tooltip>
  );
};

export default StatTile;
