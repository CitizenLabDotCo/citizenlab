import { removeUrlLocale } from 'utils/removeUrlLocale';

type PopupEntryPoint = 'popup_on_visit' | 'popup_after_action';
type EntryPoint =
  | PopupEntryPoint
  | 'content_builder_widget'
  | 'platform'
  | 'direct_link';

export interface IIdeaSource {
  entry_point: EntryPoint;
  referrer_domain?: string;
}

// Kept in memory only, so nothing about the visit is stored on the device.
let landingPath: string | undefined;
let popupEntryPoint: PopupEntryPoint | undefined;
let invitation: { entryPoint: EntryPoint; surveyPath: string } | undefined;

const normalizePath = (pathname: string) =>
  `/${removeUrlLocale(pathname).replace(/^\/|\/$/g, '')}`;

// Must run when the app starts, before the router moves away from the first page.
export const captureLanding = () => {
  landingPath = normalizePath(window.location.pathname);
};

export const notePopupShown = (entryPoint: PopupEntryPoint) => {
  popupEntryPoint = entryPoint;
};

// An invitation counts for the survey it led to only, so a later survey in the
// same visit is not credited to it.
export const notePopupClicked = (surveyPath: string) => {
  // A popup that was opened as a preview was never noted as shown.
  if (!popupEntryPoint) return;

  invitation = {
    entryPoint: popupEntryPoint,
    surveyPath: normalizePath(surveyPath),
  };
};

export const noteWidgetClicked = (surveyPath: string) => {
  invitation = {
    entryPoint: 'content_builder_widget',
    surveyPath: normalizePath(surveyPath),
  };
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

  return {
    // A survey opened in a new tab from a page of the platform also counts as a
    // direct link: our pages send no referrer, so it cannot be told apart.
    entry_point: landingPath === path ? 'direct_link' : 'platform',
    referrer_domain: referrerDomain,
  };
};
