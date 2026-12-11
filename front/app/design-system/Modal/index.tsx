import React from 'react';

import { Modal as AriaModal, ModalOverlay } from 'react-aria-components';

import DialogLayout, { DialogLayoutProps } from './DialogLayout';
import styles from './Modal.module.css';
import '../tokens.css';

export type { DialogAction } from './DialogLayout';

type ModalProps = DialogLayoutProps & {
  size?: 440 | 560 | 760 | 866 | 920;
  // Tabs: the body has no padding and does not scroll, so a tab column and a
  // scrolling panel can run from the head line to the footer line.
  layout?: 'default' | 'tabs';
  // The 866 and 920 sizes have a fixed height. Hug takes the content's height
  // instead, up to the maximum, and only then scrolls.
  height?: 'fixed' | 'hug';
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  // Also dismiss it on a press on the backdrop.
  isDismissable?: boolean;
  'data-cy'?: string;
};

// Escape and Close dismiss it; a press on the backdrop only with isDismissable.
const Modal = ({
  title,
  description,
  children,
  primaryAction,
  secondaryAction,
  leadingAction,
  showClose = true,
  isCloseDisabled,
  size = 560,
  layout = 'default',
  height = 'fixed',
  isOpen,
  onOpenChange,
  isDismissable = false,
  'data-cy': dataCy,
}: ModalProps) => (
  <ModalOverlay
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    isDismissable={isDismissable && !isCloseDisabled}
    isKeyboardDismissDisabled={isCloseDisabled}
    className={styles.overlay}
  >
    <AriaModal
      className={`${styles.modal} ${styles.lowHead} ${styles[`size${size}`]} ${
        height === 'hug' ? styles.hug : ''
      }`}
    >
      <DialogLayout
        title={title}
        description={description}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        leadingAction={leadingAction}
        showClose={showClose}
        isCloseDisabled={isCloseDisabled}
        titleClassName={styles.lowTitle}
        bodyClassName={layout === 'tabs' ? styles.tabsBody : undefined}
        data-cy={dataCy}
      >
        {children}
      </DialogLayout>
    </AriaModal>
  </ModalOverlay>
);

export default Modal;
