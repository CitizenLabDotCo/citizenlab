import React, { useLayoutEffect, useRef, useState } from 'react';

import Badge from 'design-system/Badge';
import Tooltip from 'design-system/Tooltip';
import TooltipTarget from 'design-system/Tooltip/TooltipTarget';

import { ChipFit, fitChips } from './fitChips';
import styles from './IdeaTable.module.css';

// The space between two chips, as --gv-space-4.
const GAP = 4;

interface Props {
  label: string;
  labels: string[];
  // `ai`: auto tags, which the assistant wrote.
  tone?: 'neutral' | 'ai';
}

/**
 * One line of tags. Each shows whole while it fits; the rest fold into "+N",
 * which lists them on hover. A first tag too long for the cell is cut with
 * "…" and shows its name on hover. Tags are changed in the idea panel.
 */
const TagChips = ({ label, labels, tone = 'neutral' }: Props) => {
  const cellRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<ChipFit>({
    shown: labels.length,
    isCut: false,
  });
  const labelsKey = labels.join('\n');

  // Measured before the row is painted, and again when the column's width
  // changes. The hidden copy keeps every chip at its natural width.
  useLayoutEffect(() => {
    const cell = cellRef.current;
    const measure = measureRef.current;
    if (!cell || !measure) return;

    const update = () => {
      const chips = [...measure.children] as HTMLElement[];
      const more = chips.pop();
      const next = fitChips(
        chips.map((chip) => chip.offsetWidth),
        cell.clientWidth,
        GAP,
        more?.offsetWidth ?? 0
      );
      setFit((current) =>
        current.shown === next.shown && current.isCut === next.isCut
          ? current
          : next
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(cell);
    return () => observer.disconnect();
  }, [labelsKey]);

  if (labels.length === 0) return null;

  const shown = Math.min(fit.shown, labels.length);
  const hidden = labels.slice(shown);
  const chip = (name: string) => (
    <Badge use="note" tone={tone}>
      {name}
    </Badge>
  );

  return (
    <span ref={cellRef} className={styles.tags} role="group" aria-label={label}>
      {labels.slice(0, shown).map((name, index) =>
        index === 0 && fit.isCut ? (
          <Tooltip key={name} content={name}>
            <TooltipTarget className={styles.cutTag} aria-label={name}>
              <span>{chip(name)}</span>
            </TooltipTarget>
          </Tooltip>
        ) : (
          <span key={name} className={styles.tag}>
            {chip(name)}
          </span>
        )
      )}
      {hidden.length > 0 && (
        <Tooltip content={hidden.join(', ')}>
          <TooltipTarget className={styles.more} aria-label={hidden.join(', ')}>
            <Badge use="note" tone={tone} hasStar={false}>
              {`+${hidden.length}`}
            </Badge>
          </TooltipTarget>
        </Tooltip>
      )}
      <span ref={measureRef} className={styles.measure} aria-hidden>
        {labels.map((name) => (
          <span key={name}>{chip(name)}</span>
        ))}
        <span>
          <Badge use="note" tone={tone} hasStar={false}>
            {`+${labels.length - 1}`}
          </Badge>
        </span>
      </span>
    </span>
  );
};

export default TagChips;
