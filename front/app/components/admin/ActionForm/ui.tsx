// Small presentational building blocks shared across the panel. Kept here so
// the section components read top-to-bottom as layout.

import React, { ReactNode, useContext, useState } from 'react';

import {
  Box,
  Text,
  Icon,
  IconNames,
  IconTooltip,
  colors,
} from '@citizenlab/cl2-component-library';
import { transparentize } from 'polished';
import styled from 'styled-components';

import DsIcon, { IconName } from 'design-system/Icon';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import styles from './ActionFormDs.module.css';
import DesignSystemContext from './DesignSystemContext';
import { SummaryChip } from './logic';

/** A muted, all-caps section label with an icon and optional helper tooltip. */
export const SectionHeader = ({
  icon,
  panelIcon,
  title,
  tooltip,
}: {
  icon: IconNames;
  // The library icon drawn in the redesigned back office.
  panelIcon: IconName;
  title: string;
  tooltip?: string;
}) =>
  useContext(DesignSystemContext) ? (
    <div className={styles.sectionHeader}>
      <span className={styles.sectionIcon}>
        <DsIcon name={panelIcon} />
      </span>
      {title}
      {tooltip && <TooltipMark content={tooltip} />}
    </div>
  ) : (
    <Box display="flex" alignItems="center" gap="8px" mb="12px">
      <Icon name={icon} width="18px" height="18px" fill={colors.coolGrey600} />
      <Text
        as="span"
        m="0"
        fontSize="xs"
        fontWeight="bold"
        color="coolGrey600"
        style={{ letterSpacing: '0.04em', textTransform: 'uppercase' }}
      >
        {title}
      </Text>
      {tooltip && <IconTooltip content={tooltip} iconSize="14px" />}
    </Box>
  );

const CHIP_COLORS = { bg: colors.grey100, fg: colors.grey700 };

/** A compact pill used in the collapsed summary row. */
export const Chip = ({ chip }: { chip: SummaryChip }) => {
  return (
    <Box
      display="inline-flex"
      alignItems="center"
      gap="4px"
      px="8px"
      py="2px"
      borderRadius="4px"
      bgColor={CHIP_COLORS.bg}
    >
      <Icon name={chip.icon} width="12px" height="12px" fill={CHIP_COLORS.fg} />
      <Text
        as="span"
        m="0"
        fontSize="xs"
        fontWeight="semi-bold"
        color="coolGrey700"
      >
        {chip.label}
      </Text>
    </Box>
  );
};

/**
 * A single progressive-disclosure row: collapsed it shows just a title + a
 * muted one-line summary of its current value; expanded it reveals its
 * controls. This is the main tool against "the interface is too full" — every
 * optional setting hides behind one of these until the admin opens it.
 *
 * When `locked` is set the row is disabled: it can't be expanded, its children
 * are never rendered, and a lock icon with a tooltip (`lockedTooltip`) explains
 * why. Used to gate a section behind the tenant's pricing plan.
 */
export const Expander = ({
  icon,
  panelIcon,
  title,
  summary,
  children,
  defaultOpen = false,
  locked = false,
  lockedTooltip,
  dataCy,
}: {
  icon: IconNames;
  // The library icon drawn in the redesigned back office.
  panelIcon: IconName;
  title: string;
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  locked?: boolean;
  lockedTooltip?: string;
  dataCy?: string;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const designSystem = useContext(DesignSystemContext);

  if (designSystem && locked) {
    return (
      <div data-cy={dataCy} className={styles.expanderLocked}>
        <span className={styles.expanderIcon}>
          <DsIcon name="chevron-right-16" />
        </span>
        <span className={styles.expanderIcon}>
          <DsIcon name={panelIcon} />
        </span>
        <span className={styles.expanderTitle}>{title}</span>
        {lockedTooltip && (
          <TooltipMark label={lockedTooltip}>
            <DsIcon name="lock-16" />
          </TooltipMark>
        )}
      </div>
    );
  }

  if (designSystem) {
    return (
      <div data-cy={dataCy}>
        <button
          data-expander-toggle
          type="button"
          className={styles.expanderToggle}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={styles.expanderIcon}>
            <DsIcon name={open ? 'chevron-down-16' : 'chevron-right-16'} />
          </span>
          <span className={styles.expanderIcon}>
            <DsIcon name={panelIcon} />
          </span>
          <span className={styles.expanderTitle}>{title}</span>
          {!open && <span className={styles.expanderSummary}>{summary}</span>}
        </button>
        {open && <div className={styles.expanderBody}>{children}</div>}
      </div>
    );
  }

  if (locked) {
    return (
      <Box data-cy={dataCy}>
        <Box w="100%" display="flex" alignItems="center" gap="10px" py="12px">
          <Icon
            name="chevron-right"
            width="16px"
            height="16px"
            fill={colors.coolGrey300}
          />
          <Icon
            name={icon}
            width="16px"
            height="16px"
            fill={colors.coolGrey300}
          />
          <Text
            as="span"
            m="0"
            fontSize="s"
            fontWeight="semi-bold"
            color="coolGrey500"
          >
            {title}
          </Text>
          {lockedTooltip && (
            <IconTooltip
              icon="lock"
              iconSize="16px"
              iconColor={colors.coolGrey500}
              content={lockedTooltip}
            />
          )}
          <Box flex="1 1 auto" />
        </Box>
      </Box>
    );
  }

  return (
    <Box data-cy={dataCy}>
      <Box
        data-expander-toggle
        as="button"
        type="button"
        w="100%"
        display="flex"
        alignItems="center"
        gap="10px"
        py="12px"
        background="transparent"
        style={{ border: 'none', cursor: 'pointer', textAlign: 'left' }}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon
          name={open ? 'chevron-down' : 'chevron-right'}
          width="16px"
          height="16px"
          fill={colors.coolGrey600}
        />
        <Icon
          name={icon}
          width="16px"
          height="16px"
          fill={colors.coolGrey600}
        />
        <Text
          as="span"
          m="0"
          fontSize="s"
          fontWeight="semi-bold"
          color="primary"
        >
          {title}
        </Text>
        <Box flex="1 1 auto" />
        {!open && (
          <Text as="span" m="0" fontSize="xs" color="coolGrey600">
            {summary}
          </Text>
        )}
      </Box>
      {open && (
        <Box pl="26px" pb="14px">
          {children}
        </Box>
      )}
    </Box>
  );
};

/**
 * Read-only view of a panel whose settings are not its own to change (they are
 * inherited from the platform defaults). Everything inside is put under a grey
 * wash and made inert, except the expander toggles: those only show and hide
 * information, so they stay usable and are lifted above the wash.
 */
export const ReadOnlyOverlay = styled(Box)`
  position: relative;

  > * {
    pointer-events: none;
  }

  [data-expander-toggle] {
    position: relative;
    z-index: 2;
    pointer-events: auto;
  }

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background-color: ${transparentize(0.65, colors.grey200)};
  }
`;
