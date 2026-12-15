import React, { ReactNode } from 'react';

import Disclosure from 'design-system/Disclosure';
import Icon, { IconName } from 'design-system/Icon';
import IconButton from 'design-system/IconButton';
import { MenuTrigger } from 'design-system/Menu';

import styles from './RuleCard.module.css';

type Props = {
  title: string;
  icon: IconName;
  // The rule's place in an ordered list, drawn before the icon.
  rank?: number;
  // The rule's condition in words, under the title.
  summary?: string;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  // Marks the card as one about the question the modal was opened from.
  isHighlighted?: boolean;
  // A Menu with the rule's actions, opened from the "…" button.
  menu: ReactNode;
  menuLabel: string;
  children: ReactNode;
  'data-cy'?: string;
};

// One rule in the logic modal (Figma Survey builder/Rule card and Visibility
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
  <Disclosure
    title={title}
    description={summary}
    leading={
      <>
        {rank !== undefined && <span className={styles.rank}>{rank}</span>}
        <Icon name={icon} />
      </>
    }
    actions={
      <MenuTrigger>
        <IconButton icon="more-horizontal-16" aria-label={menuLabel} />
        {menu}
      </MenuTrigger>
    }
    isExpanded={isExpanded}
    onExpandedChange={onExpandedChange}
    isHighlighted={isHighlighted}
    data-cy={dataCy}
  >
    {children}
  </Disclosure>
);

export default RuleCard;
