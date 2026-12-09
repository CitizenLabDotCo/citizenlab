import React, { ReactNode } from 'react';

import styles from './ManageLayout.module.css';
import 'design-system/tokens.css';

interface Props {
  side: ReactNode;
  children: ReactNode;
  // A panel to the right of the list, e.g. Ask AI.
  aside?: ReactNode;
  // In px. The aside can be resized.
  asideWidth?: number;
  // The aside takes the place of the side column and the list, which stay
  // mounted so they keep their state.
  isAsideExpanded?: boolean;
  // The bottom strip under the columns, its content at the end: Ask AI and
  // the open chats.
  footer?: ReactNode;
  // A view that takes the place of the side column and the list, e.g. the
  // review queue. They stay mounted, so they keep their state.
  cover?: ReactNode;
  // The list scrolls inside the column, below its toolbar, instead of the
  // whole column scrolling.
  listScrolls?: boolean;
  // The side column steps aside, so the timeline, the list and the aside are
  // the only three panels.
  isSideHidden?: boolean;
  // A floating side panel is open over the layout: the aside steps away
  // until it closes, and the bottom strip stays in view above its veil.
  hasFloatingPanel?: boolean;
}

// The frame every method's Manage view shares. Each column scrolls on its own,
// so the cards stay in view while the list is scrolled. Both are positioned
// so the hidden input of a toggle stays in its column when it gets focus.
const ManageLayout = ({
  side,
  children,
  aside,
  asideWidth,
  isAsideExpanded = false,
  footer,
  cover,
  listScrolls = false,
  isSideHidden = false,
  hasFloatingPanel = false,
}: Props) => {
  const isExpanded = !!aside && isAsideExpanded;
  // The width changes while dragging, so it can't be a class.
  const asideStyle =
    asideWidth === undefined || isExpanded
      ? undefined
      : { flexBasis: asideWidth, width: asideWidth };

  return (
    <div className={styles.frame} data-strip={!!footer || undefined}>
      <div
        className={styles.layout}
        data-aside-expanded={isExpanded || undefined}
        data-covered={!!cover || undefined}
      >
        <div className={styles.side} hidden={isSideHidden}>
          {side}
        </div>
        <div
          className={`${styles.main} intercom-product-tour-manage-list`}
          data-list-scrolls={listScrolls || undefined}
        >
          {children}
        </div>
        {cover && <div className={styles.cover}>{cover}</div>}
        {aside && (
          <div
            className={styles.aside}
            style={asideStyle}
            hidden={hasFloatingPanel}
          >
            {aside}
          </div>
        )}
      </div>
      {footer && (
        <div
          className={styles.footer}
          data-page-strip
          // A floating side panel leaves the strip usable: React Aria keeps
          // a top-layer element out of what a modal makes inert.
          data-react-aria-top-layer={hasFloatingPanel || undefined}
        >
          {footer}
        </div>
      )}
    </div>
  );
};

export default ManageLayout;
