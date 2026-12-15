// The presentational pieces of the mode picker. Only this folder renders them.

import React, { ReactNode, useContext } from 'react';

import {
  Box,
  Text,
  Icon,
  IconNames,
  colors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';

import DsIcon, { IconName } from 'design-system/Icon';

import styles from '../../ActionFormDs.module.css';
import DesignSystemContext from '../../DesignSystemContext';

/** Inline "this isn't possible because…" note shown next to disabled controls. */
export const Hint = ({ children }: { children: ReactNode }) => (
  <Box
    display="flex"
    alignItems="center"
    gap="6px"
    px="10px"
    py="6px"
    borderRadius={stylingConsts.borderRadius}
    bgColor={colors.grey50}
  >
    <Icon
      name="info-outline"
      width="14px"
      height="14px"
      fill={colors.coolGrey500}
    />
    <Text as="span" m="0" fontSize="xs" color="coolGrey600">
      {children}
    </Text>
  </Box>
);

/** A selectable card for the top-level access-mode choice. */
export const ModeCard = ({
  icon,
  panelIcon,
  title,
  description,
  descriptionTone,
  selected,
  className,
  onClick,
}: {
  icon: IconNames;
  // The library icon drawn in the redesigned back office.
  panelIcon: IconName;
  title: string;
  description: string;
  descriptionTone?: 'danger';
  selected: boolean;
  className?: string;
  onClick: () => void;
}) =>
  useContext(DesignSystemContext) ? (
    <button
      type="button"
      className={`${styles.modeCard} ${className ?? ''}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className={styles.modeIcon}>
        <DsIcon name={panelIcon} />
      </span>
      <span className={styles.modeTitle}>{title}</span>
      <span
        className={
          descriptionTone === 'danger'
            ? styles.modeDescriptionDanger
            : styles.modeDescription
        }
      >
        {description}
      </span>
    </button>
  ) : (
    <Box
      as="button"
      type="button"
      flex="1 1 200px"
      p="12px"
      display="flex"
      alignItems="flex-start"
      gap="8px"
      borderRadius="8px"
      border={`1px solid ${selected ? colors.teal400 : colors.borderLight}`}
      bgColor={selected ? colors.teal50 : colors.white}
      style={{ cursor: 'pointer', textAlign: 'left' }}
      className={className}
      onClick={onClick}
    >
      {/* The icon is a flex child, so a long description would otherwise squeeze
        it narrower than its 20px — and by a different amount per card. The
        wrapper keeps every card's icon at the same size. */}
      <Box display="flex" flexShrink={0}>
        <Icon
          name={icon}
          width="20px"
          height="20px"
          fill={selected ? colors.teal500 : colors.coolGrey500}
        />
      </Box>
      <Box display="flex" flexDirection="column" gap="4px">
        <Text as="span" m="0" fontSize="s" fontWeight="bold" color="primary">
          {title}
        </Text>
        <Text
          as="span"
          m="0"
          fontSize="xs"
          color={descriptionTone === 'danger' ? 'red600' : 'coolGrey600'}
        >
          {description}
        </Text>
      </Box>
    </Box>
  );
