import React, { ReactNode } from 'react';

import {
  Button as AriaButton,
  Link as AriaLink,
  ToggleButton as AriaToggleButton,
  PressEvent,
} from 'react-aria-components';

import Icon, { IconName } from '../Icon';
import Tooltip from '../Tooltip';

import styles from './IconButton.module.css';
import '../tokens.css';

type VariantProps =
  | {
      variant?: 'ghost';
      isSelected?: undefined;
    }
  | {
      variant?: 'ghost';
      // A ghost toggle in a row of ghost actions, such as a thumbs up on an answer.
      isSelected: boolean;
      href?: never;
    }
  | {
      variant: 'bordered';
      isSelected?: undefined;
    }
  | {
      variant: 'bordered';
      // Setting isSelected makes it a ToggleButton, which can't be a link.
      isSelected: boolean;
      href?: never;
    }
  | {
      // The assistant's round, filled button: Send in a chat.
      variant: 'ai';
      isSelected?: undefined;
    };

type ActionProps =
  | {
      href?: undefined;
      target?: never;
      onPress?: (e: PressEvent) => void;
      'aria-expanded'?: boolean;
      'aria-controls'?: string;
    }
  | {
      // Renders a link instead of a button; navigation goes through the Provider's router.
      href: string;
      // An outside page, such as a support article, opens in a new tab.
      target?: '_blank';
      onPress?: never;
      'aria-expanded'?: never;
      'aria-controls'?: never;
    };

type IconButtonProps = VariantProps & {
  icon: IconName;
  // Names the button and is the text of its tooltip.
  'aria-label': string;
  // 32: bordered only, a list toolbar's button (radius 6, quiet border and icon).
  // 30: ghost, the stepper and close of a floating side panel's head.
  size?: 32 | 30 | 28 | 24;
  // Ghost only. Ai: the assistant's star, for an action the assistant takes.
  tone?: 'default' | 'strong' | 'ai';
  // A circle instead of radius 8, such as Add files in a chat composer.
  isRound?: boolean;
  isDisabled?: boolean;
  // Looks disabled but stays focusable; the tooltip shows the reason instead of the aria-label.
  disabledReason?: ReactNode;
  'aria-describedby'?: string;
  'data-cy'?: string;
} & ActionProps;

const TONE_CLASSES = {
  default: '',
  strong: styles.strong,
  // Not `.ai`: that is the round variant.
  ai: styles.assistant,
};

const IconButton = ({
  icon,
  'aria-label': ariaLabel,
  variant = 'ghost',
  size = 28,
  tone = 'default',
  isRound = false,
  isSelected,
  isDisabled,
  disabledReason,
  onPress,
  href,
  target,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
  'aria-describedby': ariaDescribedBy,
  'data-cy': dataCy,
}: IconButtonProps) => {
  const className = `${styles.iconButton} ${styles[variant]} ${
    styles[`size${size}`]
  } ${TONE_CLASSES[tone]}${isRound ? ` ${styles.round}` : ''}`;

  const hasReason = !!disabledReason;

  const isToggle = isSelected !== undefined;

  const button = isToggle ? (
    <AriaToggleButton
      className={className}
      isSelected={isSelected}
      isDisabled={isDisabled && !hasReason}
      aria-disabled={hasReason ? true : undefined}
      onPress={hasReason ? undefined : onPress}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-describedby={ariaDescribedBy}
      aria-label={ariaLabel}
      data-cy={dataCy}
    >
      <Icon name={icon} className={styles.icon} />
      {isSelected && variant === 'bordered' && (
        <span className={styles.selectedDot} aria-hidden />
      )}
    </AriaToggleButton>
  ) : href && !hasReason ? (
    <AriaLink
      className={className}
      href={href}
      target={target}
      rel={target === '_blank' ? 'noreferrer' : undefined}
      isDisabled={isDisabled}
      aria-describedby={ariaDescribedBy}
      aria-label={ariaLabel}
      data-cy={dataCy}
    >
      <Icon name={icon} className={styles.icon} />
    </AriaLink>
  ) : (
    <AriaButton
      className={className}
      type="button"
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-describedby={ariaDescribedBy}
      isDisabled={isDisabled && !hasReason}
      aria-disabled={hasReason ? true : undefined}
      onPress={hasReason ? undefined : onPress}
      aria-label={ariaLabel}
      data-cy={dataCy}
    >
      <Icon name={icon} className={styles.icon} />
    </AriaButton>
  );

  return (
    <Tooltip content={hasReason ? disabledReason : ariaLabel}>{button}</Tooltip>
  );
};

export default IconButton;
