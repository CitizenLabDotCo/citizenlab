import { BehaviorSubject, Subject } from 'rxjs';

import { IUser } from 'api/users/types';

import { HttpError } from 'utils/cl-react-query/fetcher';

import { ignoreExpectedErrors } from '.';

// The session upgrade tests describe when the session gets upgraded, only through
// what the module can observe from the outside: whether the visitor is signed in
// (the API's answer to /users/me, and the auth cookie), and the current-user stream.
// They don't depend on how the module finds out whether the visitor is signed in.

// Is the browser signed in? The API sets (or clears) the auth cookie and the
// signed-in cookie together.
let signedInOnServer = false;
const user = { data: { id: 'user-id', type: 'user' } } as unknown as IUser;

// What a request to a path fails with, if anything.
let requestErrors: Record<string, unknown> = {};

type FetcherArgs = {
  path: string;
  body?: { pageview?: { client_path: string } };
};

const mockFetcher = jest.fn(({ path }: FetcherArgs) => {
  if (path in requestErrors) {
    return Promise.reject(requestErrors[path]);
  }
  return Promise.resolve(
    path === '/users/me' && signedInOnServer ? user : null
  );
});
jest.mock('utils/cl-react-query/fetcher', () => ({
  __esModule: true,
  default: (args: FetcherArgs) => mockFetcher(args),
  HttpError: jest.requireActual('utils/cl-react-query/fetcher').HttpError,
  isGatewayTimeout: jest.requireActual('utils/cl-react-query/fetcher')
    .isGatewayTimeout,
}));

jest.mock('utils/auth/signedInCookie', () => ({
  hasSignedInCookie: () => signedInOnServer,
}));

let mockAuthUserStream: BehaviorSubject<IUser | null | undefined>;
jest.mock('api/me/authUserStream', () => ({
  __esModule: true,
  get default() {
    return mockAuthUserStream;
  },
}));

jest.mock('utils/analytics', () => ({
  pageChanges$: new Subject(),
  virtualPageViews$: new Subject(),
}));
jest.mock('containers/App/constants', () => ({
  API_PATH: '/web_api/v1',
  locales: ['en'],
}));
jest.mock('utils/getRoutePattern', () => ({ getRoutePattern: jest.fn() }));

const upgradeCount = () =>
  mockFetcher.mock.calls.filter(
    ([{ path }]) => path === '/sessions/current/upgrade'
  ).length;

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

// Loads the app with the visitor signed in or not, as on a fresh page load.
const loadPage = async ({ signedIn }: { signedIn: boolean }) => {
  signedInOnServer = signedIn;
  // The current user is still loading.
  mockAuthUserStream = new BehaviorSubject<IUser | null | undefined>(undefined);

  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('.').default.beforeMountApplication();
  });
  await flushPromises();

  // The app's current-user query answers.
  mockAuthUserStream.next(signedIn ? user : null);
  await flushPromises();
};

// The API sets (or clears) the auth cookie, then the app reloads the current user.
const signIn = async () => {
  signedInOnServer = true;
  mockAuthUserStream.next(user);
  await flushPromises();
};

const signOut = async () => {
  signedInOnServer = false;
  mockAuthUserStream.next(undefined); // the current user is reset
  mockAuthUserStream.next(null);
  await flushPromises();
};

const refetchUser = async () => {
  mockAuthUserStream.next({ ...user });
  await flushPromises();
};

describe('impact tracking: session upgrade', () => {
  beforeEach(() => {
    mockFetcher.mockClear();
  });

  it('upgrades the session once when a visitor signs in', async () => {
    await loadPage({ signedIn: false });
    await signIn();

    expect(upgradeCount()).toBe(1);
  });

  it('does not upgrade again when the signed-in user is refetched', async () => {
    await loadPage({ signedIn: false });
    await signIn();
    await refetchUser();
    await refetchUser();

    expect(upgradeCount()).toBe(1);
  });

  it('does not upgrade for a visitor who stays signed out', async () => {
    await loadPage({ signedIn: false });
    mockAuthUserStream.next(null);
    await flushPromises();

    expect(upgradeCount()).toBe(0);
  });

  it('does not upgrade for a user who was signed in when the page loaded', async () => {
    await loadPage({ signedIn: true });
    await refetchUser();

    expect(upgradeCount()).toBe(0);
  });

  it('upgrades again after signing out and back in', async () => {
    await loadPage({ signedIn: false });
    await signIn();
    await signOut();
    await signIn();

    expect(upgradeCount()).toBe(2);
  });

  it('upgrades when a user signed in at page load signs out and back in', async () => {
    await loadPage({ signedIn: true });
    await signOut();
    expect(upgradeCount()).toBe(0);

    await signIn();
    expect(upgradeCount()).toBe(1);
  });

  // While the app reloads the current user, the stream first gets the old value
  // (still signed out). The upgrade must not wait for /users/me to answer.
  it('upgrades as soon as the app starts reloading the user after signing in', async () => {
    await loadPage({ signedIn: false });

    signedInOnServer = true;
    mockAuthUserStream.next(null);
    await flushPromises();

    expect(upgradeCount()).toBe(1);
  });

  // The CI failure: the app's first answer (signed out) never reaches the stream,
  // because signing up reloads the current user before that answer came in.
  it('upgrades when the stream goes straight from loading to the signed-in user', async () => {
    signedInOnServer = false;
    mockAuthUserStream = new BehaviorSubject<IUser | null | undefined>(
      undefined
    );
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('.').default.beforeMountApplication();
    });
    await flushPromises();

    await signIn();

    expect(upgradeCount()).toBe(1);
  });
});

// Jest fails a test on any unhandled rejection, which is what Sentry reports.
describe('impact tracking: failed requests', () => {
  const originalFetch = global.fetch;
  const networkError = new TypeError('Load failed');
  const pageViewPath = '/sessions/session-id/track_pageview';

  const pageViewsSent = () =>
    mockFetcher.mock.calls
      .filter(([{ path }]) => path === pageViewPath)
      .map(([{ body }]) => body?.pageview?.client_path);

  // Starts a session and returns the subjects the app sends page changes to.
  const sessionCreated = {
    ok: true,
    status: 201,
    json: () => Promise.resolve({ data: { id: 'session-id' } }),
  };

  const startSession = async ({
    sessionError,
    sessionResponse = sessionCreated,
  }: { sessionError?: Error; sessionResponse?: object } = {}) => {
    signedInOnServer = false;
    mockAuthUserStream = new BehaviorSubject<IUser | null | undefined>(null);
    global.fetch = sessionError
      ? jest.fn().mockRejectedValue(sessionError)
      : jest.fn().mockResolvedValue(sessionResponse);

    let analytics: typeof import('utils/analytics') | undefined;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('.').default.beforeMountApplication();
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      analytics = require('utils/analytics');
    });
    analytics?.pageChanges$.next({ path: '/en' });
    await flushPromises();
    return analytics;
  };

  beforeEach(() => {
    mockFetcher.mockClear();
  });

  afterEach(() => {
    requestErrors = {};
    global.fetch = originalFetch;
  });

  it('sends tracking requests with keepalive, so they survive a redirect', async () => {
    await startSession();

    expect(global.fetch).toHaveBeenCalledWith(
      '/web_api/v1/sessions',
      expect.objectContaining({ keepalive: true })
    );
    expect(mockFetcher).toHaveBeenCalledWith(
      expect.objectContaining({ path: pageViewPath, keepalive: true })
    );
  });

  it('ignores a session that fails to start because of the network', async () => {
    await startSession({ sessionError: networkError });

    expect(pageViewsSent()).toEqual([]);
  });

  it('ignores page views that fail because of the network', async () => {
    requestErrors = { [pageViewPath]: networkError };
    const analytics = await startSession();
    analytics?.pageChanges$.next({ path: '/en/projects' });
    analytics?.virtualPageViews$.next('/en/projects/survey');
    await flushPromises();

    expect(pageViewsSent()).toEqual(
      expect.arrayContaining(['/en/projects', '/en/projects/survey'])
    );
  });

  it('ignores a session upgrade that fails because of the network', async () => {
    requestErrors = { '/sessions/current/upgrade': networkError };
    await startSession();
    await signIn();

    expect(upgradeCount()).toBe(1);
  });

  it('ignores a session request the server fails', async () => {
    await startSession({
      sessionResponse: {
        ok: false,
        status: 502,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      },
    });

    expect(pageViewsSent()).toEqual([]);
  });

  it('ignores page views and upgrades for a session the API does not find', async () => {
    const notFound = new HttpError('Unsupported case. No valid JSON.', 404);
    requestErrors = {
      [pageViewPath]: notFound,
      '/sessions/current/upgrade': notFound,
    };
    const analytics = await startSession();
    analytics?.pageChanges$.next({ path: '/en/projects' });
    await signIn();

    expect(pageViewsSent()).toEqual(expect.arrayContaining(['/en/projects']));
    expect(upgradeCount()).toBe(1);
  });

  it('ignores a page view that fails with a gateway timeout', () => {
    const timeout = new HttpError('Gateway timeout', 504);

    expect(() => ignoreExpectedErrors(timeout)).not.toThrow();
  });

  // The fetcher already reports these, so rethrowing only adds an unhandled rejection.
  it('ignores a page view that fails because the server is down', () => {
    [500, 502, 503].forEach((status) => {
      const outage = new HttpError('Unsupported case. No valid JSON.', status);

      expect(() => ignoreExpectedErrors(outage)).not.toThrow();
    });
  });

  it('ignores every 5xx page view failure, but not the last 4xx', () => {
    [501, 504, 599].forEach((status) => {
      const outage = new HttpError('Unsupported case. No valid JSON.', status);

      expect(() => ignoreExpectedErrors(outage)).not.toThrow();
    });

    const clientError = new HttpError('Bad request', 499);
    expect(() => ignoreExpectedErrors(clientError)).toThrow(clientError);
  });

  it('ignores page views and upgrades that fail because the server is down', async () => {
    const outage = new HttpError('Unsupported case. No valid JSON.', 503);
    requestErrors = {
      [pageViewPath]: outage,
      '/sessions/current/upgrade': outage,
    };
    const analytics = await startSession();
    analytics?.pageChanges$.next({ path: '/en/projects' });
    await signIn();

    expect(pageViewsSent()).toEqual(expect.arrayContaining(['/en/projects']));
    expect(upgradeCount()).toBe(1);
  });

  it('still surfaces other HTTP errors', () => {
    const clientError = new HttpError('Unprocessable entity', 422);

    expect(() => ignoreExpectedErrors(clientError)).toThrow(clientError);
  });

  it('ignores the network error of every browser engine', () => {
    [
      'Failed to fetch',
      'Load failed',
      'NetworkError when attempting to fetch resource.',
      // As rewritten by Sentry's fetch instrumentation.
      'Load failed (example.org)',
    ].forEach((message) => {
      expect(() => ignoreExpectedErrors(new TypeError(message))).not.toThrow();
    });
  });

  it('still surfaces a TypeError from a bug in our code', () => {
    const bug = new TypeError(
      "Cannot read properties of undefined (reading 'id')"
    );

    expect(() => ignoreExpectedErrors(bug)).toThrow(bug);
  });
});
