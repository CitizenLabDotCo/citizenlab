import authUserStream from 'api/me/authUserStream';

import { API_PATH, locales } from 'containers/App/constants';

import { pageChanges$, virtualPageViews$ } from 'utils/analytics';
import { hasSignedInCookie } from 'utils/auth/signedInCookie';
import fetcher, { HttpError } from 'utils/cl-react-query/fetcher';
import { getRoutePattern } from 'utils/getRoutePattern';
import { ModuleConfiguration } from 'utils/moduleUtils';

let sessionId: string | undefined;
let previousPathTracked: string | undefined;
let sessionTracked = false;

// fetch's network error in Chromium, WebKit and Firefox. Matched by prefix:
// Sentry may append the host, e.g. "Load failed (example.org)".
const NETWORK_ERROR_MESSAGES = [
  'Failed to fetch',
  'Load failed',
  'NetworkError when attempting to fetch resource.',
];

const isNetworkError = (error: unknown) =>
  error instanceof TypeError &&
  NETWORK_ERROR_MESSAGES.some((message) => error.message.startsWith(message));

// The API finds no session for the visitor, e.g. their IP changed or the
// session request never arrived.
const isMissingSession = (error: unknown) =>
  error instanceof HttpError && error.status === 404;

// The server is down or failing (500, 502, 503, 504, ...). The fetcher has
// either reported it already or it was a dropped connection; rethrowing only
// adds an unhandled rejection.
const isServerError = (error: unknown) =>
  error instanceof HttpError && error.status >= 500;

// Losing a tracking call to any of these is expected; rethrow anything else.
export const ignoreExpectedErrors = (error: unknown) => {
  if (
    isNetworkError(error) ||
    isMissingSession(error) ||
    isServerError(error)
  ) {
    return;
  }
  throw error;
};

const trackSessionStarted = async (path: string) => {
  // eslint-disable-next-line
  const referrer = document.referrer ?? window.frames?.top?.document.referrer;

  const response = await fetch(`${API_PATH}/sessions`, {
    method: 'POST',
    credentials: 'include', // Include cookies (session, auth tokens)
    keepalive: true, // Ensure tracking finishes after the page unloads
    body: JSON.stringify({
      session: {
        referrer,
      },
    }),
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // If the user is a bot, we will get a 204 (no content) response.
  // In this case, we can't track the session.
  if (response.status === 204) {
    return;
  }

  // A failed request has no session to track.
  if (!response.ok) return;

  const data = await response.json();

  // In some cases, we don't get data back.
  // Not sure why, but we can't track the session in this case.
  sessionId = data?.data?.id;

  // Because the first page view depends on the response of the session creation,
  // we handle it here and ignore the first page view event (see below).
  trackPageView(path).catch(ignoreExpectedErrors);
};

const upgradeSession = () => {
  fetcher({
    path: `/sessions/current/upgrade`,
    action: 'patch',
    body: {},
  }).catch(ignoreExpectedErrors);
};

const trackPageView = async (path: string) => {
  // For some reason, sometimes the page view event is triggered twice
  // for the same path. This prevents that.
  if (previousPathTracked === path) return;

  // We also only start tracking page views after the session has been created.
  if (sessionId === undefined) return;

  previousPathTracked = path;

  const route = getRoutePattern(path);

  // keepalive: survives a redirect, e.g. to an SSO provider.
  await fetcher({
    path: `/sessions/${sessionId}/track_pageview`,
    action: 'post',
    keepalive: true,
    body: {
      pageview: {
        client_path: path,
        route,
      },
    },
  });
};

const stripPath = (path: string) => {
  if (path.length < 2) return path;
  if (path.endsWith('/')) return path.slice(0, -1);
  return path;
};

const hasLocale = (path: string) => {
  for (const locale of locales) {
    if (path.startsWith(`/${locale}/`) || path === `/${locale}`) {
      return true;
    }
  }

  return false;
};

const configuration: ModuleConfiguration = {
  beforeMountApplication: () => {
    pageChanges$.subscribe((e) => {
      // We remove the trailing slash from the path,
      // so that we don't track e.g. /en and /en/ as two different paths.
      const strippedPath = stripPath(e.path);

      if (hasLocale(strippedPath)) {
        if (!sessionTracked) {
          // This will also track the first page view
          trackSessionStarted(strippedPath).catch(ignoreExpectedErrors);
          sessionTracked = true;
        } else {
          trackPageView(strippedPath).catch(ignoreExpectedErrors);
        }
      }
    });

    virtualPageViews$.subscribe((path) => {
      trackPageView(path).catch(ignoreExpectedErrors);
    });

    // Upgrade the session when a visitor signs in, not when a user who was already
    // signed in when the page loaded is loaded or refetched. The signed-in cookie tells
    // right away, so the upgrade goes out as soon as the app starts reloading the user
    // after signing in. The API finds the current session itself, so this doesn't
    // need sessionId.
    let wasSignedIn = hasSignedInCookie();
    authUserStream.subscribe(() => {
      const isSignedIn = hasSignedInCookie();
      if (!wasSignedIn && isSignedIn) {
        upgradeSession();
      }
      wasSignedIn = isSignedIn;
    });
  },
};

export default configuration;
