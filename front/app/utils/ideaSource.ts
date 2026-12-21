import { removeUrlLocale } from 'utils/removeUrlLocale';

export type PopupEntryPoint =
  | 'popup_homepage'
  | 'popup_custom_page'
  | 'popup_project_custom_page'
  | 'popup_after_event'
  | 'popup_after_vote'
  | 'popup_preview';
export type ContentBuilderWidgetEntryPoint =
  | 'content_builder_widget_homepage'
  | 'content_builder_widget_custom_page'
  | 'content_builder_widget_project_custom_page';
type EntryPoint =
  | PopupEntryPoint
  | ContentBuilderWidgetEntryPoint
  | 'embedded_widget'
  | 'platform'
  | 'direct_link';

export interface IIdeaSource {
  entry_point: EntryPoint;
  referrer_domain?: string;
}

// Kept in memory only, so nothing about the visit is stored on the device.
// `landing` is the address the visit started on.
let landing: URL | undefined;
let popupEntryPoint: PopupEntryPoint | undefined;
let invitation: { entryPoint: EntryPoint; surveyPath: string } | undefined;

const normalizePath = (pathname: string) =>
  `/${removeUrlLocale(pathname).replace(/^\/|\/$/g, '')}`;

// Must run when the app starts, before the router moves away from the first page.
export const captureLanding = () => {
  landing = new URL(window.location.href);
};

export const notePopupShown = (entryPoint: PopupEntryPoint) => {
  popupEntryPoint = entryPoint;
};

// An invitation counts for the survey it led to only, so a later survey in the
// same visit is not credited to it.
export const notePopupClicked = (surveyPath: string) => {
  if (!popupEntryPoint) return;

  invitation = {
    entryPoint: popupEntryPoint,
    surveyPath: normalizePath(surveyPath),
  };
};

export const noteWidgetClicked = (
  entryPoint: ContentBuilderWidgetEntryPoint,
  surveyPath: string
) => {
  invitation = { entryPoint, surveyPath: normalizePath(surveyPath) };
};

const getReferrerHost = () => {
  try {
    return new URL(document.referrer).hostname;
  } catch {
    return undefined;
  }
};

// The source of a response that is created on the survey page at `pathname`.
export const getIdeaSource = (pathname: string): IIdeaSource => {
  const path = normalizePath(pathname);
  const referrerHost = getReferrerHost();
  // Our own domain says nothing about where the visit came from.
  const referrerDomain =
    referrerHost === window.location.hostname ? undefined : referrerHost;

  if (invitation?.surveyPath === path) {
    return {
      entry_point: invitation.entryPoint,
      referrer_domain: referrerDomain,
    };
  }

  const landedHere = !!landing && normalizePath(landing.pathname) === path;
  // The links of a widget on another website carry this tag.
  const fromWidget = landing?.searchParams.get('utm_source') === 'widget';

  if (!landedHere) {
    return { entry_point: 'platform', referrer_domain: referrerDomain };
  }

  return {
    // A survey opened in a new tab from a page of the platform also counts as a
    // direct link: our pages send no referrer, so it cannot be told apart.
    entry_point: fromWidget ? 'embedded_widget' : 'direct_link',
    referrer_domain: referrerDomain,
  };
};
