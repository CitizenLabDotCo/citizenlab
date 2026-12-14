import React, { ReactNode } from 'react';

import Icon, { IconName } from '../Icon';

import styles from './Badge.module.css';
import '../tokens.css';

type UseProps =
  // The value pill of a setting card.
  | { use?: 'summary'; icon?: IconName }
  // A fact about an option (method picker cards). Figma draws it without an icon.
  | { use: 'note'; icon?: undefined }
  // The assistant's advice on an option, such as Recommended: its star, square.
  | { use: 'ai'; icon?: undefined };

type Tone = 'neutral' | 'selected' | 'ai';

type Props = UseProps & {
  children: ReactNode;
  // Neutral = system default; Selected = set or changed by the user, or
  // reviewed. AI (proposed) = written by the assistant, e.g. an auto tag in a
  // list cell: in the assistant's colours, with its star.
  tone?: Tone;
  // The AI tone's star; left out on a count of more such badges, e.g. "+2".
  hasStar?: boolean;
};

const TONE_CLASSES: Record<Tone, string> = {
  neutral: styles.neutral,
  selected: styles.selected,
  ai: styles.aiTone,
};

const Badge = ({
  children,
  tone = 'neutral',
  use = 'summary',
  icon,
  hasStar = true,
}: Props) => (
  <span
    className={`${styles.badge} ${TONE_CLASSES[tone]} ${styles[use]}`}
    // A narrow setting card cuts its summary; the title then shows all of it.
    title={
      use === 'summary' && typeof children === 'string' ? children : undefined
    }
  >
    {use === 'ai' && <Icon name="sparkle-16" className={styles.aiStar} />}
    {tone === 'ai' && use !== 'ai' && hasStar && (
      <Icon name="sparkle-16" className={styles.toneStar} />
    )}
    {icon && <Icon name={icon} className={styles.icon} />}
    <span className={styles.label}>{children}</span>
  </span>
);

export default Badge;
