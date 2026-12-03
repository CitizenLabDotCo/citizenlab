import React from 'react';

import Icon from 'design-system/Icon';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import { IIdeaData } from 'api/ideas/types';

import styles from './LikelySpamMark.module.css';
import useLikelySpamReasons from './useLikelySpamReasons';
import 'design-system/tokens.css';

interface Props {
  idea: IIdeaData;
}

// Marks a listed input that is likely spam; the tooltip says why.
const LikelySpamMark = ({ idea }: Props) => {
  const reasons = useLikelySpamReasons(idea);

  if (!reasons) return null;

  return (
    <TooltipMark label={reasons}>
      <Icon name="triangle-alert-16" className={styles.icon} />
    </TooltipMark>
  );
};

export default LikelySpamMark;
