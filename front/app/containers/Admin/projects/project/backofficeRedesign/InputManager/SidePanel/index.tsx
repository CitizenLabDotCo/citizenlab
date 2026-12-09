import React, { KeyboardEvent, useEffect, useRef } from 'react';

import DesignSystemSidePanel from 'design-system/SidePanel';
import Spinner from 'design-system/Spinner';

import useIdeaById from 'api/ideas/useIdeaById';
import useRestoreIdeas from 'api/ideas/useRestoreIdeas';
import { IPhaseData } from 'api/phases/types';

import { ManagerType } from 'components/admin/PostManager';
import { preloadOfficialFeedbackModeratorParts } from 'components/PostShowComponents/OfficialFeedback/moderatorParts';

import RestoreBanner from '../../SurveyResponseManager/RestoreBanner';

import IdeaOverview from './IdeaOverview';
import LikelySpamBanner from './LikelySpamBanner';
import PanelHeader, { PanelNavigation } from './PanelHeader';
import styles from './SidePanel.module.css';
import 'design-system/tokens.css';

const isEditable = (target: EventTarget): target is HTMLElement =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

// Escape first leaves the field being typed in, so its text isn't lost; a
// second Escape closes the panel. Focus moves to the panel content rather than
// the page, so that second Escape still reaches the panel. Runs while bubbling,
// so widgets that handle Escape themselves (open menus, search fields) still go
// first.
const blurFieldOnEscape = (event: KeyboardEvent<HTMLDivElement>) => {
  const { target, currentTarget } = event;
  if (
    event.key !== 'Escape' ||
    event.isDefaultPrevented() ||
    // Modals and popovers opened from the panel are portalled elsewhere.
    !(target instanceof Node) ||
    !currentTarget.contains(target) ||
    !isEditable(target)
  ) {
    return;
  }

  currentTarget.focus({ preventScroll: true });
  event.stopPropagation();
};

interface Props {
  ideaId: string | undefined;
  type: ManagerType;
  context: string;
  listedPhase: IPhaseData | undefined;
  navigation: PanelNavigation | undefined;
  onEdit: (ideaId: string) => void;
  onClose: () => void;
  /** Runs after the input is deleted from the panel. Closes it by default. */
  onDeleted?: () => void;
  isEditing: boolean;
}

const SidePanel = ({
  ideaId,
  type,
  context,
  listedPhase,
  navigation,
  onEdit,
  onClose,
  onDeleted = onClose,
  isEditing,
}: Props) => {
  const { data: idea, isPlaceholderData } = useIdeaById(ideaId);
  const isLoaded = !!idea && !isPlaceholderData;
  const restorableUntil = idea?.data.attributes.restorable_until;
  const { mutate: restoreIdeas } = useRestoreIdeas();
  const contentRef = useRef<HTMLDivElement>(null);

  // A modal opened from the panel can leave focus on the page when it closes,
  // where Escape no longer reaches the panel.
  const wasEditing = useRef(isEditing);
  useEffect(() => {
    if (wasEditing.current && !isEditing) {
      requestAnimationFrame(() => {
        const content = contentRef.current;
        if (content && !content.contains(document.activeElement)) {
          content.focus({ preventScroll: true });
        }
      });
    }
    wasEditing.current = isEditing;
  }, [isEditing]);

  // The panel stays mounted while closed, so this runs before the first idea opens.
  useEffect(() => {
    preloadOfficialFeedbackModeratorParts();
  }, []);

  return (
    <DesignSystemSidePanel
      variant="floating"
      isOpen={!!ideaId}
      onOpenChange={(isOpen) => {
        // The edit modal sits on top of the panel; closing it keeps the panel.
        if (!isOpen && !isEditing) onClose();
      }}
      title={context}
      headActions={navigation && <PanelHeader navigation={navigation} />}
    >
      <div
        id="e2e-side-modal-content"
        ref={contentRef}
        className={styles.content}
        role="presentation"
        tabIndex={-1}
        onKeyDown={blurFieldOnEscape}
      >
        {!isLoaded && !!ideaId && (
          <div className={styles.loading}>
            <Spinner />
          </div>
        )}
        {idea && isLoaded && (
          <>
            {restorableUntil ? (
              <RestoreBanner
                restorableUntil={restorableUntil}
                onRestore={() =>
                  restoreIdeas([idea.data.id], { onSuccess: onClose })
                }
              />
            ) : (
              <LikelySpamBanner idea={idea.data} />
            )}
            {/* Keyed, so a draft update or comment stays with its own input. */}
            <IdeaOverview
              key={idea.data.id}
              idea={idea.data}
              type={type}
              listedPhase={listedPhase}
              onEdit={() => onEdit(idea.data.id)}
              onDeleted={onDeleted}
            />
          </>
        )}
      </div>
    </DesignSystemSidePanel>
  );
};

export default SidePanel;
