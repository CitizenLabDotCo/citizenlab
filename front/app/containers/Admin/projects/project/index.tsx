import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useAuthUser from 'api/me/useAuthUser';
import usePhase from 'api/phases/usePhase';
import { IProjectData } from 'api/projects/types';
import useProjectById from 'api/projects/useProjectById';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import EarlyAccessBanner from 'containers/Admin/projects/_shared/earlyAccess/EarlyAccessBanner';
import IntroModal from 'containers/Admin/projects/_shared/earlyAccess/IntroModal';

import LanguageButtonContext from 'components/admin/MultilocFields/LanguageButtonContext';
import { PageSaveProvider } from 'components/admin/PageSaveContext';
import { PhasePreviewDraftProvider } from 'components/admin/PhasePreview/DraftContext';

import { canModerateProject } from 'utils/permissions/rules/projectPermissions';
import { Outlet as RouterOutlet, useMatchRoute, useParams } from 'utils/router';

import ProjectWorkspace from './backofficeRedesign';
import Event from './backofficeRedesign/Event';
import NewPhase from './backofficeRedesign/NewPhase';
import { ParticipationPanelProvider } from './backofficeRedesign/ParticipationPanelContext';
import PhaseSetup from './backofficeRedesign/Phase/PhaseSetup';
import UnsavedChangesGuard from './backofficeRedesign/UnsavedChangesGuard';
import WorkspaceLoading from './backofficeRedesign/WorkspaceSkeleton/WorkspaceLoading';
import ProjectHeader from './projectHeader';
import ProjectSidebar from './projectPage/ProjectSidebar';

type WorkspacePage = 'newPhase' | 'event' | 'project';

const FULL_PAGE_ROUTES = [
  '/$locale/admin/projects/$projectId/phases/$phaseId/form/edit',
  '/$locale/admin/projects/$projectId/phases/$phaseId/survey-form/edit',
  '/$locale/admin/projects/$projectId/phases/$phaseId/input-importer',
  '/$locale/admin/projects/$projectId/analysis/$analysisId',
] as const;

const workspacePage = (
  onNewPhaseRoute: boolean,
  onEventRoute: boolean
): WorkspacePage => {
  if (onNewPhaseRoute) return 'newPhase';
  if (onEventRoute) return 'event';
  return 'project';
};

const AdminProjectsProjectIndex = ({ project }: { project: IProjectData }) => {
  const { data: authUser } = useAuthUser();
  const { phaseId } = useParams({ strict: false });
  const { data: phase, isLoading: phaseLoading } = usePhase(phaseId);
  const workspaceEnabled = useProjectBackofficeRedesign();
  const matchRoute = useMatchRoute();
  const onNewPhaseRoute = !!matchRoute({
    to: '/$locale/admin/projects/$projectId/phases/new',
  });
  const onEventRoute = !!matchRoute({
    to: '/$locale/admin/projects/$projectId/events/$id',
  });
  // The invitation to the new back office waits for a regular page rather
  // than opening over an editor that covers the whole page.
  const onFullPageRoute = FULL_PAGE_ROUTES.some((to) => matchRoute({ to }));
  const projectId = project.id;
  const page = workspacePage(onNewPhaseRoute, onEventRoute);

  const selectedPhase = phaseId ? phase?.data : undefined;

  if (!canModerateProject(project, authUser)) {
    return null;
  }

  if (workspaceEnabled) {
    return (
      <LanguageButtonContext.Provider value>
        <ParticipationPanelProvider projectId={projectId}>
          <PhasePreviewDraftProvider>
            <PageSaveProvider>
              <UnsavedChangesGuard />
              {page === 'newPhase' && <NewPhase project={project} />}
              {page === 'event' && <Event project={project} />}
              {page === 'project' && (
                <ProjectWorkspace
                  project={project}
                  phase={selectedPhase}
                  phasePending={!!phaseId && phaseLoading}
                  sidePanel={
                    selectedPhase && (
                      <PhaseSetup
                        key={selectedPhase.id}
                        projectId={projectId}
                        phase={selectedPhase}
                      />
                    )
                  }
                >
                  <RouterOutlet />
                </ProjectWorkspace>
              )}
            </PageSaveProvider>
          </PhasePreviewDraftProvider>
        </ParticipationPanelProvider>
      </LanguageButtonContext.Provider>
    );
  }

  return (
    <Box
      data-cy="e2e-admin-projects-project-index"
      display="flex"
      flexDirection="column"
      height="100vh"
      overflow="hidden"
    >
      <EarlyAccessBanner inset />
      {!onFullPageRoute && <IntroModal />}
      <ProjectHeader projectId={projectId} />
      <Box display="flex" flexGrow={1} minHeight="0" overflow="hidden">
        <ProjectSidebar projectId={projectId} />
        <Box flexGrow={1} minWidth="0" overflowY="auto">
          <RouterOutlet />
        </Box>
      </Box>
    </Box>
  );
};

const AdminProjectsProjectIndexWrapper = () => {
  const { projectId } = useParams({ strict: false }) as { projectId: string };
  const { data: project } = useProjectById(projectId);

  if (!project) return <WorkspaceLoading fallback={null} />;

  return <AdminProjectsProjectIndex project={project.data} />;
};

export default AdminProjectsProjectIndexWrapper;
