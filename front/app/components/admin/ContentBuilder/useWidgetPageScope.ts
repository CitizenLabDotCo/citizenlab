import useCustomPageById from 'api/custom_pages/useCustomPageById';
import useCustomPageBySlug from 'api/custom_pages/useCustomPageBySlug';
import useProjectFolderBySlug from 'api/project_folders/useProjectFolderBySlug';
import useProjectBySlug from 'api/projects/useProjectBySlug';

import { useLocation, useParams } from 'utils/router';

export type WidgetPageScope =
  | { type: 'loading' }
  // A page that belongs to no project or folder: the homepage or a custom page.
  | { type: 'none' }
  | { type: 'project'; id: string }
  | { type: 'folder'; id: string };

const LOADING: WidgetPageScope = { type: 'loading' };

// The project or folder a widget's page belongs to. Builder routes carry the id; front-office
// routes carry a slug, which is a project's or folder's only on their own routes. A project's
// static page is edited in the custom page builder, and also opens at `/pages/:slug`; both
// routes name only the page, so there the project comes from the page. Until a lookup
// returns, the answer is `loading`, so a widget never mistakes a project's page for a page
// of its own.
const useWidgetPageScope = (): WidgetPageScope => {
  const { projectId, folderId, slug, customPageId } = useParams({
    strict: false,
  });
  const { pathname } = useLocation();
  const projectSlug = pathname.includes('/projects/') ? slug : undefined;
  const folderSlug = pathname.includes('/folders/') ? slug : undefined;
  const pageSlug =
    !projectSlug && pathname.includes('/pages/') ? slug : undefined;
  const { data: project } = useProjectBySlug(projectSlug);
  const { data: folder } = useProjectFolderBySlug(folderSlug);
  const { data: customPageById } = useCustomPageById(
    projectId ? undefined : customPageId
  );
  const { data: customPageBySlug } = useCustomPageBySlug(pageSlug);

  if (projectId) return { type: 'project', id: projectId };
  if (folderId) return { type: 'folder', id: folderId };
  if (projectSlug) {
    return project ? { type: 'project', id: project.data.id } : LOADING;
  }
  if (folderSlug) {
    return folder ? { type: 'folder', id: folder.data.id } : LOADING;
  }
  if (customPageId || pageSlug) {
    const customPage = customPageById ?? customPageBySlug;
    if (!customPage) return LOADING;
    const pageProjectId = customPage.data.attributes.project_id;
    return pageProjectId
      ? { type: 'project', id: pageProjectId }
      : { type: 'none' };
  }
  return { type: 'none' };
};

export default useWidgetPageScope;
