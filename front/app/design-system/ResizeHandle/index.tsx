import React, { KeyboardEvent, useRef } from 'react';

import { mergeProps, useFocusRing, useMove } from 'react-aria';

import styles from './ResizeHandle.module.css';
import '../tokens.css';

// How far an arrow key moves the edge.
const KEY_STEP = 16;

type Props = {
  'aria-label': string;
  // The width of the panel, in px.
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

// A grip on the start edge of a panel, in the gap before it: dragging it
// towards the start widens the panel. The panel must be positioned.
const ResizeHandle = ({
  'aria-label': ariaLabel,
  value,
  min,
  max,
  onChange,
}: Props) => {
  // The width while dragging, which moves ahead of the value the parent renders.
  const width = useRef(value);
  const clamp = (next: number) =>
    Math.round(Math.min(max, Math.max(min, next)));
  const { focusProps, isFocusVisible } = useFocusRing();

  const { moveProps } = useMove({
    onMoveStart: () => {
      width.current = value;
    },
    onMove: ({ deltaX, pointerType }) => {
      const step = pointerType === 'keyboard' ? deltaX * KEY_STEP : deltaX;
      width.current = clamp(width.current - step);
      onChange(width.current);
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Home') onChange(max);
    if (event.key === 'End') onChange(min);
  };

  return (
    <div
      {...mergeProps(moveProps, focusProps, { onKeyDown: handleKeyDown })}
      className={styles.handle}
      role="separator"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      data-focus-visible={isFocusVisible || undefined}
    >
      <span className={styles.grip} aria-hidden />
    </div>
  );
};

export default ResizeHandle;
