import React, { ReactNode } from 'react';

import {
  Button as AriaButton,
  Disclosure as AriaDisclosure,
  DisclosurePanel,
  Heading,
  MenuTrigger,
} from 'react-aria-components';

import Icon, { IconName } from '../../Icon';
import IconButton from '../../IconButton';

import styles from './RuleCard.module.css';
import '../../tokens.css';

type Props = {
  title: ReactNode;
  icon: IconName;
  // The rule's place in an ordered list, drawn before the icon.
  rank?: number;
  // A line after the title, shown while the card is collapsed.
  summary?: ReactNode;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  // Marks the card as one about the question the person is looking at.
  isHighlighted?: boolean;
  // A Menu with the rule's actions, opened from the "…" button.
  menu?: ReactNode;
  menuLabel?: string;
  children: ReactNode;
  'data-cy'?: string;
};

// One rule in a list of rules (Figma Survey builder/Rule card and Visibility
// card): the header opens the rule's fields below it.
const RuleCard = ({
  title,
  icon,
  rank,
  summary,
  isExpanded,
  onExpandedChange,
  isHighlighted = false,
  menu,
  menuLabel,
  children,
  'data-cy': dataCy,
}: Props) => (
  <AriaDisclosure
    className={styles.card}
    isExpanded={isExpanded}
    onExpandedChange={onExpandedChange}
    data-highlighted={isHighlighted || undefined}
    data-cy={dataCy}
  >
    <div className={styles.header}>
      <Heading level={4} className={styles.heading}>
        <AriaButton slot="trigger" className={styles.trigger}>
          {rank !== undefined && <span className={styles.rank}>{rank}</span>}
          <Icon name={icon} className={styles.icon} />
          <span className={styles.title}>{title}</span>
          {summary && <span className={styles.summary}>{summary}</span>}
          <span className={styles.chevronBox}>
            <Icon name="chevron-down-12" className={styles.chevron} />
          </span>
        </AriaButton>
      </Heading>
      {menu && menuLabel && (
        <MenuTrigger>
          <IconButton icon="more-horizontal-16" aria-label={menuLabel} />
          {menu}
        </MenuTrigger>
      )}
    </div>
    <DisclosurePanel className={styles.panel}>
      <div className={styles.body}>{children}</div>
    </DisclosurePanel>
  </AriaDisclosure>
);

export default RuleCard;
