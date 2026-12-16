import useProjectFolderBySlug from 'api/project_folders/useProjectFolderBySlug';

import { useLocation, useParams } from 'utils/router';

// The folder description builder routes carry the folder's id; the folder's front office
// carries its slug. A `slug` param exists on other routes too, so the lookup is limited to
// folder routes, as useWidgetProjectId does for projects.
const useWidgetFolderId = () => {
  const { folderId, slug } = useParams({ strict: false });
  const { pathname } = useLocation();
  const folderSlug = pathname.includes('/folders/') ? slug : undefined;
  const { data: folder } = useProjectFolderBySlug(
    folderId ? undefined : folderSlug
  );
  return folderId || folder?.data.id;
};

export default useWidgetFolderId;
