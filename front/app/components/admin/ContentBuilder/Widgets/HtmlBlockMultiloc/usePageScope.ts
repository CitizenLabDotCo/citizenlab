import { ImpactStatsScope } from 'api/impact_stats/types';

import useWidgetFolderId from 'components/admin/ContentBuilder/useWidgetFolderId';
import useWidgetProjectId from 'components/admin/ContentBuilder/useWidgetProjectId';

// What a "page." variable counts: the project or folder whose page the block is on. None on
// the homepage and on custom pages that are not a project's.
const usePageScope = (): ImpactStatsScope | undefined => {
  const projectId = useWidgetProjectId();
  const folderId = useWidgetFolderId();

  if (projectId) return { scope_type: 'project', scope_id: projectId };
  if (folderId) return { scope_type: 'folder', scope_id: folderId };
  return undefined;
};

export default usePageScope;
