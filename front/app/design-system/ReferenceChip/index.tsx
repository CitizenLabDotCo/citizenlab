import React, { ReactNode, useId, useRef, useState } from 'react';

import { mergeProps, useFocusWithin, useHover, useKeyboard } from 'react-aria';
import { Popover } from 'react-aria-components';

import Button from '../Button';
import surfaces from '../surfaces.module.css';
import { TOOLTIP_DELAY } from '../Tooltip';
import UnstyledButton from '../UnstyledButton';

import styles from './ReferenceChip.module.css';
import '../tokens.css';

export { default as ReferencePreview } from './ReferencePreview';

// Time to move the pointer from the chip onto its card.
const CLOSE_DELAY = 200;

type Props = {
  // The source's number in the answer.
  children: number;
  // What a press does, e.g. "Open source 2".
  'aria-label': string;
  // What the source is, in a card under the chip on hover and focus: a
  // ReferencePreview.
  preview: ReactNode;
  // The card's button, which does what a press on the chip does.
  openLabel: string;
  onPress: () => void;
  // The source open on screen.
  isCurrent?: boolean;
  // The source was deleted after the answer was made: the chip stays in
  // place but does not open, and its tooltip says why.
  deletedReason?: string;
};

// A numbered source inside an AI answer.
const ReferenceChip = ({
  children,
  'aria-label': ariaLabel,
  preview,
  openLabel,
  onPress,
  isCurrent = false,
  deletedReason,
}: Props) => {
  // The card is placed against the chip.
  const chipRef = useRef<HTMLSpanElement>(null);
  // The card opens and closes a moment after the pointer moves, so it
  // survives the way from the chip to the card. The pending change lives
  // across renders without causing one.
  const timer = useRef<number>();
  const [isOpen, setIsOpen] = useState(false);
  // Escape closes the card until focus or the pointer leaves the chip, so
  // the chip keeping or getting back focus does not open it again.
  const [isDismissed, setIsDismissed] = useState(false);
  const cardId = useId();

  const openLater = (open: boolean) => {
    window.clearTimeout(timer.current);
    if (open && isDismissed) return;
    timer.current = window.setTimeout(
      () => setIsOpen(open),
      open ? TOOLTIP_DELAY : CLOSE_DELAY
    );
  };
  const close = () => {
    window.clearTimeout(timer.current);
    setIsOpen(false);
  };
  const open = () => {
    close();
    onPress();
  };
  const chipButton = () => chipRef.current?.querySelector('button');
  const dismiss = () => {
    close();
    setIsDismissed(true);
  };

  const { hoverProps } = useHover({
    onHoverChange: (isHovered) => {
      if (!isHovered) setIsDismissed(false);
      openLater(isHovered);
    },
  });
  const { focusWithinProps } = useFocusWithin({
    onFocusWithinChange: (isFocused) => {
      if (!isFocused) setIsDismissed(false);
      openLater(isFocused);
    },
  });
  const { keyboardProps } = useKeyboard({
    onKeyDown: (event) => {
      const openButton = document
        .getElementById(cardId)
        ?.querySelector('button');
      if (event.key === 'Escape' && isOpen) {
        dismiss();
      } else if (
        event.key === 'Tab' &&
        !event.shiftKey &&
        isOpen &&
        openButton
      ) {
        // On to the card's Open, which sits apart from the page.
        event.preventDefault();
        openButton.focus();
      } else {
        event.continuePropagation();
      }
    },
  });
  // On the card, the pointer or focus keeps it open. Tab out of the card goes
  // on after the chip, as React Aria's popover does.
  const { hoverProps: cardHoverProps } = useHover({
    onHoverStart: () => window.clearTimeout(timer.current),
    onHoverEnd: () => openLater(false),
  });
  const { focusWithinProps: cardFocusProps } = useFocusWithin({
    onFocusWithinChange: (isFocused) =>
      isFocused ? window.clearTimeout(timer.current) : openLater(false),
  });
  const { keyboardProps: cardKeyboardProps } = useKeyboard({
    onKeyDown: (event) => {
      const chip = chipButton();
      if (!chip) {
        event.continuePropagation();
      } else if (event.key === 'Escape') {
        // Back on the chip first, then closed, so its focus does not open
        // the card again.
        chip.focus();
        dismiss();
      } else {
        event.continuePropagation();
      }
    },
  });

  if (deletedReason) {
    return (
      <span className={styles.wrapper} data-deleted>
        <UnstyledButton
          className={styles.chip}
          aria-label={ariaLabel}
          disabledReason={deletedReason}
        >
          {children}
        </UnstyledButton>
      </span>
    );
  }

  return (
    <span
      ref={chipRef}
      className={styles.wrapper}
      data-current={isCurrent || undefined}
      {...mergeProps(hoverProps, focusWithinProps, keyboardProps)}
    >
      <UnstyledButton
        className={styles.chip}
        aria-label={ariaLabel}
        // What the card says, as the tooltip it replaced did.
        aria-describedby={isOpen ? cardId : undefined}
        onPress={open}
      >
        {children}
      </UnstyledButton>
      <Popover
        triggerRef={chipRef}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        isNonModal
        placement="bottom end"
        offset={6}
        className={`${surfaces.dropdown} ${styles.card}`}
      >
        <div
          id={cardId}
          className={styles.cardBody}
          {...mergeProps(cardHoverProps, cardFocusProps, cardKeyboardProps)}
        >
          {preview}
          <div className={styles.cardActions}>
            <Button size={28} onPress={open}>
              {openLabel}
            </Button>
          </div>
        </div>
      </Popover>
    </span>
  );
};

export default ReferenceChip;
