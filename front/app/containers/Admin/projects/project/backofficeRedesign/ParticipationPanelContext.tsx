import React, { ReactNode, createContext, useContext, useState } from 'react';

import useWindowSize from 'component-library/hooks/useWindowSize';

import usePhases from 'api/phases/usePhases';

// In windows up to this width the setup panel and the preview need the room.
export const COLLAPSED_MAX_WIDTH = 1440;

interface ParticipationPanel {
  pending: boolean;
  collapsed: boolean;
  // Only a toggle by the admin animates; the default state just appears.
  animate: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const ParticipationPanelContext = createContext<ParticipationPanel | null>(
  null
);

interface Props {
  projectId: string;
  // A phase is open: its own panels need the room.
  inPhase: boolean;
  children: ReactNode;
}

export const ParticipationPanelProvider = ({
  projectId,
  inPhase,
  children,
}: Props) => {
  const { data: phases, isPlaceholderData } = usePhases(projectId, 'all');
  const { windowWidth } = useWindowSize();
  const [choice, setChoice] = useState<{
    projectId: string;
    collapsed: boolean;
  }>();
  const chosen = choice?.projectId === projectId ? choice : undefined;

  // Until the admin toggles it, the panel stays closed in a phase, in
  // windows up to 1440 px wide and while the project has no methods, and
  // opens on its own once the first one is added. Spotlight surveys count as
  // methods: the panel lists them too.
  // Placeholder data still belongs to the previous project.
  const pending = !chosen && (isPlaceholderData || !phases);
  const collapsed = chosen
    ? chosen.collapsed
    : inPhase ||
      windowWidth <= COLLAPSED_MAX_WIDTH ||
      phases?.data.length === 0;

  return (
    <ParticipationPanelContext.Provider
      value={{
        pending,
        collapsed,
        animate: !!chosen,
        setCollapsed: (collapsed) => setChoice({ projectId, collapsed }),
      }}
    >
      {children}
    </ParticipationPanelContext.Provider>
  );
};

// Folds the timeline, so a view opening beside the list never makes a fourth
// panel: Ask AI, an input's side panel or the review view.
export const useFoldTimeline = () => {
  const { collapsed, setCollapsed } = useParticipationPanel();
  return () => {
    if (!collapsed) setCollapsed(true);
  };
};

export const useParticipationPanel = () => {
  const panel = useContext(ParticipationPanelContext);
  if (!panel) {
    throw new Error(
      'useParticipationPanel must be used inside ParticipationPanelProvider'
    );
  }
  return panel;
};
