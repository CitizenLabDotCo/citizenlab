import React from 'react';

import { Modal as AriaModal, ModalOverlay } from 'react-aria-components';

import DialogLayout, { DialogLayoutProps } from './DialogLayout';
import styles from './Modal.module.css';
import '../tokens.css';

export type { DialogAction } from './DialogLayout';

type ModalProps = DialogLayoutProps & {
  size?: 440 | 560 | 866 | 920;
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
  // Raised: lifted off the backdrop with a shadow, as the prototype's form
  // dialogs: a quiet head and footer, a compact body and a text Cancel.
  variant?: 'default' | 'raised';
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
  variant = 'default',
  'data-cy': dataCy,
}: ModalProps) => {
  const isRaised = variant === 'raised';

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={isDismissable && !isCloseDisabled}
      isKeyboardDismissDisabled={isCloseDisabled}
      className={styles.overlay}
    >
      <AriaModal
        className={`${styles.modal} ${styles.lowHead} ${
          styles[`size${size}`]
        } ${height === 'hug' ? styles.hug : ''} ${
          isRaised ? styles.raised : ''
        }`}
      >
        <DialogLayout
          title={title}
          description={description}
          primaryAction={primaryAction}
          secondaryAction={
            secondaryAction && isRaised
              ? { ...secondaryAction, variant: 'text' }
              : secondaryAction
          }
          leadingAction={leadingAction}
          showClose={showClose}
          isCloseDisabled={isCloseDisabled}
          closeIcon={isRaised ? 'x-20' : undefined}
          closeTone={isRaised ? 'strong' : undefined}
          titleClassName={styles.lowTitle}
          headClassName={isRaised ? styles.raisedHead : undefined}
          bodyClassName={
            layout === 'tabs'
              ? styles.tabsBody
              : isRaised
              ? styles.raisedBody
              : undefined
          }
          footerClassName={isRaised ? styles.raisedFooter : undefined}
          data-cy={dataCy}
        >
          {children}
        </DialogLayout>
      </AriaModal>
    </ModalOverlay>
  );
};

export default Modal;
