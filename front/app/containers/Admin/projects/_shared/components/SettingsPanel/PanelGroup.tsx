import React, {
  ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { SetupReviewCard } from 'api/phases/types';

import SetupCard from 'containers/Admin/projects/_shared/components/SetupCard';
import SummaryPill from 'containers/Admin/projects/_shared/components/SummaryPill';

import ExpandAllContext from './ExpandAllContext';
import styles from './PanelGroup.module.css';
import 'design-system/tokens.css';

// Space left under a card that is scrolled into view, as in the prototype.
const SCROLL_MARGIN = 16;
// How long an opened card is followed while its content loads.
const REVEAL_WINDOW_MS = 600;

// The panel that scrolls the card: the nearest ancestor with more content than
// it shows.
const scrollParent = (element: HTMLElement) => {
  let parent = element.parentElement;
  while (parent) {
    const { overflowY } = getComputedStyle(parent);
    const scrolls = parent.scrollHeight > parent.clientHeight;
    if (scrolls && /auto|scroll/.test(overflowY)) return parent;
    parent = parent.parentElement;
  }
  return null;
};

// What the panel does after a card is opened or closed by its button.
type PendingScroll = { kind: 'open' } | { kind: 'close'; top: number };

interface Props {
  label: string;
  reviewKey?: SetupReviewCard;
  reviewNeedsChoice?: boolean;
  defaultOpen?: boolean;
  /** Shown as a pill in the card header while the group is closed. */
  summary?: string;
  /** Turns the pill blue, e.g. once its value is edited from the default. */
  summaryActive?: boolean;
  // Holds it open while a field inside shows an error, so the error can be seen.
  hasError?: boolean;
  onClose?: () => void;
  children: ReactNode;
}

const PanelGroup = ({
  label,
  reviewKey,
  reviewNeedsChoice,
  defaultOpen = false,
  summary,
  summaryActive,
  hasError = false,
  onClose,
  children,
}: Props) => {
  const [open, setOpen] = useState(defaultOpen);
  const expandAll = useContext(ExpandAllContext);
  const [seenExpandAll, setSeenExpandAll] = useState(expandAll.count);

  // Follows each Expand all or Collapse all press; adjusted during render, as React recommends for derived state.
  if (expandAll.count !== seenExpandAll) {
    setSeenExpandAll(expandAll.count);
    setOpen(expandAll.opened);
  }
  const isOpen = open || hasError;
  const groupRef = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef<PendingScroll | null>(null);

  const toggle = () => {
    const group = groupRef.current;
    pendingScroll.current = isOpen
      ? { kind: 'close', top: group?.getBoundingClientRect().top ?? 0 }
      : { kind: 'open' };
    if (isOpen) onClose?.();
    setOpen(!isOpen);
  };

  // An opened card scrolls just enough to be seen whole, or to its top when it
  // is taller than the panel. A closed card keeps its header in place, as far
  // as the panel can still scroll. Before paint, so nothing jumps.
  useLayoutEffect(() => {
    const pending = pendingScroll.current;
    const group = groupRef.current;
    pendingScroll.current = null;
    if (!pending || !group) return;

    const container = scrollParent(group);
    if (!container) return;

    if (pending.kind === 'close') {
      container.scrollTop += group.getBoundingClientRect().top - pending.top;
      return;
    }

    // The opened content can grow after this render (fields that load), so
    // the card is followed for a moment and brought into view as it grows.
    const reveal = () => {
      const card = group.getBoundingClientRect();
      const view = container.getBoundingClientRect();
      const overflow = card.bottom + SCROLL_MARGIN - view.bottom;
      if (overflow <= 0) return;

      container.scrollBy({
        top: Math.min(overflow, card.top - view.top),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      });
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(group);
    const stop = setTimeout(() => observer.disconnect(), REVEAL_WINDOW_MS);

    return () => {
      observer.disconnect();
      clearTimeout(stop);
    };
  }, [isOpen]);

  return (
    <div ref={groupRef} className={styles.group}>
      <SetupCard
        title={label}
        reviewKey={reviewKey}
        reviewNeedsChoice={reviewNeedsChoice}
        action={
          summary && <SummaryPill label={summary} active={summaryActive} />
        }
        button={{
          icon: isOpen ? 'chevron-up' : 'chevron-down',
          expanded: isOpen,
          onClick: toggle,
        }}
      >
        {/* Kept mounted while closed, so unsaved edits inside stay registered for saving. */}
        {children}
      </SetupCard>
    </div>
  );
};

export default PanelGroup;
