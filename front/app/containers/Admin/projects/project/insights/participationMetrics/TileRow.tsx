import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import styles from './MetricCard.module.css';

interface Props {
  // The redesigned dashboard, on screen: its tiles share one row.
  isDetailed: boolean;
  children: ReactNode;
}

// The metric tiles: in the redesign one row of equal tiles, or two rows of
// three where the dashboard is narrow (beside the chat).
const TileRow = ({ isDetailed, children }: Props) =>
  isDetailed ? (
    <div className={styles.tilesFrame}>
      <div className={styles.tiles}>{children}</div>
    </div>
  ) : (
    <Box display="flex" flexWrap="wrap" gap="16px" w="100%">
      {children}
    </Box>
  );

export default TileRow;
