import React, { ReactNode } from 'react';

import {
  Button as AriaButton,
  Link as AriaLink,
  PressEvent,
} from 'react-aria-components';

import Icon, { IconName } from '../Icon';
import { SpinnerGraphic } from '../Spinner';
import Tooltip from '../Tooltip';

import styles from './Button.module.css';
import '../tokens.css';

// Live is the project status control of a published project.
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'quiet'
  // Link-coloured text with no fill: a way out of a view, such as Back to
  // answer or Manage this idea.
  | 'quietLink'
  // Tertiary text with no fill: a secondary control at the end of a row.
  | 'quietSubtle'
  // Small strong secondary text with only a 6 px padding, whatever the size:
  // the low-key choice beside a primary button, such as Discard.
  | 'text'
  // The same in red: a destructive choice beside it, such as Delete duplicate.
  | 'textDanger'
  | 'danger'
  // Red text with no fill: a destructive action that is not the main one.
  | 'quietDanger'
  | 'live'
  // The assistant's primary button, such as the Launch of Auto-tag.
  | 'ai';

type LabelProps =
  | { children: ReactNode; 'aria-label'?: string }
  // Without a label the button needs an aria-label.
  | { children?: undefined; 'aria-label': string };

export type ButtonProps = LabelProps & {
  variant?: ButtonVariant;
  size?: 24 | 28 | 32;
  // With size 28: tighter padding and small text, so a row of batch actions
  // fits on one line (the selection bar).
  isCompact?: boolean;
  fullWidth?: boolean;
  icon?: IconName;
  trailingIcon?: IconName;
  // Draws the dropdown chevron. Set it when the button is a MenuTrigger.
  hasMenu?: boolean;
  isPending?: boolean;
  isDisabled?: boolean;
  // Looks disabled but stays focusable so the tooltip can say why.
  disabledReason?: ReactNode;
  onPress?: (e: PressEvent) => void;
  type?: 'button' | 'submit';
  form?: string;
  autoFocus?: boolean;
  // Goes somewhere while looking like a button (React Aria Link; client-side inside DesignSystemProvider).
  href?: string;
  target?: '_blank';
  id?: string;
  'aria-describedby'?: string;
  'data-cy'?: string;
};

const Button = ({
  children,
  variant = 'secondary',
  size = 32,
  isCompact = false,
  fullWidth = false,
  icon,
  trailingIcon,
  hasMenu = false,
  isPending = false,
  isDisabled = false,
  disabledReason,
  onPress,
  type = 'button',
  form,
  autoFocus,
  href,
  target,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'data-cy': dataCy,
}: ButtonProps) => {
  const isFilled =
    variant === 'primary' || variant === 'danger' || variant === 'ai';
  const hasReason = !!disabledReason;

  const className = [
    styles.button,
    fullWidth && styles.fullWidth,
    styles[variant],
    variant === 'textDanger' && styles.text,
    variant !== 'text' && variant !== 'textDanger' && styles[`size${size}`],
    isCompact ? styles.compact : styles.regularText,
    children === undefined ? styles.unlabelled : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {isPending ? (
        <SpinnerGraphic tone={isFilled ? 'inverse' : 'accent'} />
      ) : (
        icon && <Icon name={icon} className={styles.icon} />
      )}
      {children}
      {trailingIcon && <Icon name={trailingIcon} className={styles.icon} />}
      {hasMenu && <Icon name="chevron-down-12" className={styles.chevron} />}
    </>
  );

  if (href && !hasReason) {
    return (
      <AriaLink
        className={className}
        href={href}
        target={target}
        rel={target === '_blank' ? 'noreferrer' : undefined}
        isDisabled={isDisabled}
        autoFocus={autoFocus}
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        data-cy={dataCy}
      >
        {content}
      </AriaLink>
    );
  }

  const button = (
    <AriaButton
      className={className}
      // An aria-disabled submit button would still submit its form.
      type={hasReason ? 'button' : type}
      form={form}
      autoFocus={autoFocus}
      id={id}
      isPending={isPending}
      isDisabled={isDisabled && !hasReason}
      aria-disabled={hasReason ? true : undefined}
      onPress={hasReason ? undefined : onPress}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      data-cy={dataCy}
    >
      {content}
    </AriaButton>
  );

  if (!hasReason) return button;

  return <Tooltip content={disabledReason}>{button}</Tooltip>;
};

export default Button;
