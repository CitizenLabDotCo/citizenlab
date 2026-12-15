import React, { ReactNode, createContext, useContext, useState } from 'react';

import useWindowSize from 'component-library/hooks/useWindowSize';

import usePhases from 'api/phases/usePhases';
import useProjectById from 'api/projects/useProjectById';

// In windows up to this width the setup panel and the preview need the room,
// unless the project is live.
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
  const { data: project } = useProjectById(projectId);
  const { windowWidth } = useWindowSize();
  const [choice, setChoice] = useState<{
    projectId: string;
    collapsed: boolean;
  }>();
  const chosen = choice?.projectId === projectId ? choice : undefined;

  // Until the admin toggles it, the panel stays closed in a phase and while
  // the project has no methods, and opens on its own once the first one is
  // added. Spotlight surveys count as methods: the panel lists them too. A
  // live project opens it at any width, since admins then come to follow
  // participation; other projects keep it closed in windows up to 1440 px
  // wide.
  // Placeholder data still belongs to the previous project.
  const pending = !chosen && (isPlaceholderData || !phases || !project);
  const isLive = project?.data.attributes.publication_status === 'published';
  const collapsed = chosen
    ? chosen.collapsed
    : inPhase ||
      phases?.data.length === 0 ||
      (!isLive && windowWidth <= COLLAPSED_MAX_WIDTH);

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

// For views that can also render outside the project workspace.
export const useOptionalParticipationPanel = () =>
  useContext(ParticipationPanelContext);
