import React, { ReactNode } from 'react';

import { Modal as AriaModal, ModalOverlay } from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import IconButton from '../IconButton';
import DialogLayout, { DialogAction } from '../Modal/DialogLayout';
import modalMessages from '../Modal/messages';

import styles from './SidePanel.module.css';
import '../tokens.css';

type SidePanelProps = {
  // What the panel is about, in the grey head line ("Collect ideas").
  title: ReactNode;
  children: ReactNode;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  // In the head, before the close button: the "1 of 124" stepper.
  headActions?: ReactNode;
  primaryAction?: DialogAction;
  // Docked: the library's panel against the right edge, closed with a
  // chevron. Floating: a wider card with a shadow over the blurred page,
  // closed with a cross, leaving the page's bottom strip in view.
  variant?: 'docked' | 'floating';
};

// ModalOverlay + Modal anchored right, not Sheet: we own its speed and curve.
const SidePanel = ({
  title,
  children,
  isOpen,
  onOpenChange,
  headActions,
  primaryAction,
  variant = 'docked',
}: SidePanelProps) => {
  const { formatMessage } = useIntl();
  const isFloating = variant === 'floating';

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      // A click on the grey area closes the panel, as in any popup. A floating
      // panel stays open while the page's bottom strip (data-page-strip) is
      // used, as the strip stays in view beside it.
      isDismissable
      shouldCloseOnInteractOutside={
        isFloating
          ? (element) => !element.closest('[data-page-strip]')
          : undefined
      }
      className={`${styles.overlay} ${isFloating ? styles.blurred : ''}`}
    >
      <AriaModal
        className={`${styles.panel} ${isFloating ? styles.floating : ''}`}
      >
        <DialogLayout
          title={title}
          bodyClassName={styles.body}
          headActions={
            isFloating ? (
              <>
                {headActions}
                <IconButton
                  icon="x-20"
                  size={30}
                  tone="strong"
                  aria-label={formatMessage(modalMessages.close)}
                  onPress={() => onOpenChange(false)}
                  data-cy="e2e-modal-close-button"
                />
              </>
            ) : (
              headActions
            )
          }
          showClose={!isFloating}
          // The library's side panel folds away with a chevron.
          closeIcon="chevron-down-16"
          titleClassName={styles.title}
          headClassName={isFloating ? styles.floatingHead : undefined}
          primaryAction={primaryAction}
        >
          {children}
        </DialogLayout>
      </AriaModal>
    </ModalOverlay>
  );
};

export default SidePanel;
