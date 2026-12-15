import React, { ReactNode } from 'react';

import {
  Button as AriaButton,
  Disclosure as AriaDisclosure,
  DisclosurePanel,
  Heading,
  MenuTrigger,
  PressEvent,
} from 'react-aria-components';

import { InCardContext } from '../Field';
import Icon, { IconName } from '../Icon';
import CardMenuContext from '../Menu/CardMenuContext';
import { SpinnerGraphic } from '../Spinner';
import Tooltip from '../Tooltip';

import styles from './Disclosure.module.css';
import '../tokens.css';

type SharedProps = {
  title: ReactNode;
  // A line under the title (Figma Setting card, Show description).
  description?: ReactNode;
  // A Review status.
  status?: ReactNode;
  // A Badge. Hidden while the card is expanded.
  summary?: ReactNode;
};

// One line under the header that stays when the card is closed: an
// InlineStatus about the card, such as a run that stopped.
type NoticeProps = {
  notice?: ReactNode;
};

type DisclosureHeaderProps = SharedProps &
  NoticeProps & {
    header?: 'disclosure';
    tooltip?: ReactNode;
    isExpanded?: boolean;
    onExpandedChange?: (isExpanded: boolean) => void;
    isDisabled?: boolean;
    // The summary stays while the card is expanded, e.g. a count of the
    // items the card lists.
    keepSummary?: boolean;
    // Before the title, inside the toggle: an Icon, a number.
    leading?: ReactNode;
    // Next to the toggle rather than in it, such as an IconButton that opens a
    // Menu.
    actions?: ReactNode;
    // Marks the card the person is working on: selected border, tinted header.
    isHighlighted?: boolean;
    children?: ReactNode;
    'data-cy'?: string;
  };

type ButtonHeaderProps = SharedProps &
  NoticeProps & {
    header: 'button';
    tooltip?: ReactNode;
    actionIcon: IconName;
    // Danger colours only the icon (Figma Action card, Tone=Danger).
    tone?: 'danger';
    onPress?: (e: PressEvent) => void;
    'data-cy'?: string;
    isDisabled?: boolean;
    // Looks disabled but stays focusable, and its tooltip says how to enable it.
    disabledReason?: ReactNode;
    isPending?: boolean;
    // A narrow card shows its summary whole, beside a short title: e.g. a
    // count with a check. Otherwise it is cut past 96 px.
    wholeSummary?: boolean;
  };

type MenuHeaderProps = SharedProps & {
  header: 'menu';
  tooltip?: ReactNode;
  // A Menu. It opens under the card; the summary Badge shows the picked value.
  menu: ReactNode;
  isDisabled?: boolean;
  'aria-describedby'?: string;
};

type StaticHeaderProps = SharedProps & {
  header: 'static';
  spacedBody?: boolean;
  // The actions hold 32 px Buttons with a label: the header gets more room.
  hasButtons?: boolean;
  actions?: ReactNode;
  // An always-visible body.
  children?: ReactNode;
};

type Props =
  | DisclosureHeaderProps
  | ButtonHeaderProps
  | MenuHeaderProps
  | StaticHeaderProps;

// As in the Figma Setting card: the status comes before the summary, and an
// optional description sits under the title.
const HeaderContent = ({
  title,
  description,
  status,
  summary,
}: SharedProps) => (
  <>
    {description ? (
      <span className={styles.titleBlock}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </span>
    ) : (
      <span className={styles.title}>{title}</span>
    )}
    {status && <span className={styles.slot}>{status}</span>}
    {summary && <span className={styles.summary}>{summary}</span>}
  </>
);

const DisclosureCard = ({
  isExpanded,
  onExpandedChange,
  children,
  isDisabled = false,
  keepSummary = false,
  tooltip,
  notice,
  leading,
  actions,
  isHighlighted = false,
  'data-cy': dataCy,
  ...content
}: DisclosureHeaderProps) => {
  const trigger = (
    <AriaButton slot="trigger" className={styles.trigger}>
      {leading && <span className={styles.leading}>{leading}</span>}
      <HeaderContent {...content} />
      <span className={styles.iconBox}>
        <Icon name="chevron-down-16" className={styles.chevron} />
      </span>
    </AriaButton>
  );
  const heading = (
    <Heading level={4} className={styles.heading}>
      {tooltip ? <Tooltip content={tooltip}>{trigger}</Tooltip> : trigger}
    </Heading>
  );
  return (
    <AriaDisclosure
      className={styles.card}
      isExpanded={isExpanded}
      onExpandedChange={onExpandedChange}
      isDisabled={isDisabled}
      data-keep-summary={keepSummary || undefined}
      data-highlighted={isHighlighted || undefined}
      data-cy={dataCy}
    >
      {actions ? (
        <div className={styles.headerRow}>
          {heading}
          <div className={styles.rowActions}>{actions}</div>
        </div>
      ) : (
        heading
      )}
      {notice && <div className={styles.notice}>{notice}</div>}
      <DisclosurePanel className={styles.panel}>
        <div className={styles.panelContent}>
          <InCardContext.Provider value>{children}</InCardContext.Provider>
        </div>
      </DisclosurePanel>
    </AriaDisclosure>
  );
};

const ButtonCard = ({
  actionIcon,
  tone,
  onPress,
  isDisabled = false,
  disabledReason,
  isPending = false,
  wholeSummary = false,
  tooltip,
  notice,
  'data-cy': dataCy,
  ...content
}: ButtonHeaderProps) => {
  const hasReason = !!disabledReason;
  const trigger = (
    <AriaButton
      className={styles.trigger}
      isDisabled={isDisabled && !hasReason}
      aria-disabled={hasReason ? true : undefined}
      data-reason={hasReason || undefined}
      data-tone={tone}
      data-cy={dataCy}
      isPending={isPending}
      onPress={hasReason ? undefined : onPress}
    >
      <HeaderContent {...content} />
      <span className={styles.iconBox}>
        {isPending ? <SpinnerGraphic /> : <Icon name={actionIcon} />}
      </span>
    </AriaButton>
  );
  const tooltipContent = disabledReason ?? tooltip;
  return (
    <div
      className={styles.card}
      data-disabled={isDisabled || hasReason || undefined}
      data-whole-summary={wholeSummary || undefined}
    >
      {tooltipContent ? (
        <Tooltip content={tooltipContent}>{trigger}</Tooltip>
      ) : (
        trigger
      )}
      {notice && <div className={styles.notice}>{notice}</div>}
    </div>
  );
};

const MenuCard = ({
  menu,
  tooltip,
  isDisabled = false,
  'aria-describedby': ariaDescribedBy,
  ...content
}: MenuHeaderProps) => {
  const trigger = (
    <AriaButton
      className={styles.trigger}
      isDisabled={isDisabled}
      aria-describedby={ariaDescribedBy}
    >
      <HeaderContent {...content} />
      <span className={styles.iconBox}>
        <Icon name="chevron-down-16" />
      </span>
    </AriaButton>
  );
  return (
    <div className={styles.card} data-disabled={isDisabled || undefined}>
      <MenuTrigger>
        {tooltip ? <Tooltip content={tooltip}>{trigger}</Tooltip> : trigger}
        <CardMenuContext.Provider value>{menu}</CardMenuContext.Provider>
      </MenuTrigger>
    </div>
  );
};

const StaticCard = ({
  actions,
  children,
  spacedBody,
  hasButtons,
  ...content
}: StaticHeaderProps) => (
  <div
    className={styles.card}
    data-spaced-body={spacedBody || undefined}
    data-has-buttons={hasButtons || undefined}
  >
    <div className={styles.header}>
      <HeaderContent {...content} />
      {actions ? (
        <div className={styles.actions}>{actions}</div>
      ) : (
        // Keeps the status as far from the edge as on cards with a control.
        content.status && <span className={styles.iconBox} aria-hidden />
      )}
    </div>
    {children && (
      <div className={styles.body}>
        <InCardContext.Provider value>{children}</InCardContext.Provider>
      </div>
    )}
  </div>
);

const Disclosure = (props: Props) => {
  if (props.header === 'button') return <ButtonCard {...props} />;
  if (props.header === 'menu') return <MenuCard {...props} />;
  if (props.header === 'static') return <StaticCard {...props} />;
  return <DisclosureCard {...props} />;
};

export default Disclosure;
