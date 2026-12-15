import usePhase from 'api/phases/usePhase';
import useProjectById from 'api/projects/useProjectById';
import useUserById from 'api/users/useUserById';

import projectAssigneeMessages from 'components/admin/ProjectAssignee/messages';

import { useIntl } from 'utils/cl-intl';
import { useParams } from 'utils/router';
import { getFullName } from 'utils/textUtils';

import { AssigneeDraft } from './ModerationAssignee';

// Shows the pick not saved yet, like the other summaries show their drafts.
const useAssigneeSummary = (phaseId?: string, draft?: AssigneeDraft) => {
  const { formatMessage } = useIntl();
  // A phase not saved yet has no project of its own, as in ModerationAssignee.
  const { projectId: routeProjectId } = useParams({ strict: false });
  const { data: phase } = usePhase(phaseId);
  const { data: project } = useProjectById(
    phase?.data.relationships.project.data.id ??
      (phaseId ? undefined : routeProjectId)
  );
  const assigneeId =
    draft === undefined
      ? project?.data.relationships.default_assignee?.data?.id
      : draft;
  const { data: assignee } = useUserById(assigneeId);

  if (!project) return undefined;
  if (!assigneeId) return formatMessage(projectAssigneeMessages.unassigned);
  return assignee ? getFullName(assignee.data) : undefined;
};

export default useAssigneeSummary;
