import useCustomPageById from 'api/custom_pages/useCustomPageById';
import useCustomPageBySlug from 'api/custom_pages/useCustomPageBySlug';
import useProjectBySlug from 'api/projects/useProjectBySlug';

import { isPage } from 'utils/helperUtils';
import { useLocation, useParams } from 'utils/router';

// The builder routes carry the project's id; the project's front office carries its slug. A
// `slug` param exists on other routes too — a custom page's `/pages/:slug` — where it is not a
// project's, so the lookup is limited to project routes. A project's own page names only the
// page, both in the custom page builder (by id) and at `/pages/:slug`, which serves it as
// well as `/projects/:slug/pages/:pageSlug` does: there the project comes from the page.
const useWidgetProjectId = () => {
  const { projectId, slug, customPageId } = useParams({ strict: false });
  const { pathname } = useLocation();
  const onProjectRoute = pathname.includes('/projects/');
  const projectSlug = onProjectRoute ? slug : undefined;
  const pageSlug = isPage('static_page', pathname) ? slug : undefined;
  const { data: project } = useProjectBySlug(projectSlug);
  const { data: customPageById } = useCustomPageById(
    projectId ? undefined : customPageId
  );
  const { data: customPageBySlug } = useCustomPageBySlug(pageSlug);
  return (
    projectId ||
    customPageById?.data.attributes.project_id ||
    customPageBySlug?.data.attributes.project_id ||
    project?.data.id
  );
};

export default useWidgetProjectId;
