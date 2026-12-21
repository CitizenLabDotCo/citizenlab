import useCustomPageBySlug from 'api/custom_pages/useCustomPageBySlug';
import { isContentBuilderPage } from 'api/custom_pages/util';

import { isPage } from 'utils/helperUtils';
import {
  ContentBuilderWidgetEntryPoint,
  PopupEntryPoint,
} from 'utils/ideaSource';
import { useLocation, useParams } from 'utils/router';

interface PageEntryPoints<T> {
  homepage: T;
  customPage: T;
  projectCustomPage: T;
}

const ENTRY_POINTS: {
  popup: PageEntryPoints<PopupEntryPoint>;
  content_builder_widget: PageEntryPoints<ContentBuilderWidgetEntryPoint>;
} = {
  popup: {
    homepage: 'popup_homepage',
    customPage: 'popup_custom_page',
    projectCustomPage: 'popup_project_custom_page',
  },
  content_builder_widget: {
    homepage: 'content_builder_widget_homepage',
    customPage: 'content_builder_widget_custom_page',
    projectCustomPage: 'content_builder_widget_project_custom_page',
  },
};

// How a response is recorded when it comes through a Community Monitor invitation shown on
// the page the visitor is on. Nothing on a page where the invitation does not show by itself.
function useInvitationEntryPoint(
  invitation: 'popup'
): PopupEntryPoint | undefined;
function useInvitationEntryPoint(
  invitation: 'content_builder_widget'
): ContentBuilderWidgetEntryPoint | undefined;
function useInvitationEntryPoint(invitation: keyof typeof ENTRY_POINTS) {
  const { pathname } = useLocation();
  // `pageSlug` is the page of a project's page address. `slug` names a page only at a page's
  // own address: other routes use it for other things.
  const { slug, pageSlug } = useParams({ strict: false });
  const { data: page } = useCustomPageBySlug(
    pageSlug ?? (isPage('static_page', pathname) ? slug : undefined)
  );
  const entryPoints = ENTRY_POINTS[invitation];

  if (isPage('home', pathname)) return entryPoints.homepage;

  // Not on policy pages.
  if (!page || !isContentBuilderPage(page.data)) return undefined;

  // A project's page is served at its own address as well, so the page itself has to say.
  return page.data.attributes.project_id
    ? entryPoints.projectCustomPage
    : entryPoints.customPage;
}

export default useInvitationEntryPoint;
