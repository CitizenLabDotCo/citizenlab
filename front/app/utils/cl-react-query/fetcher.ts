import { captureMessage, withScope } from '@sentry/react';
import { isArray, isEmpty, isNil, omitBy } from 'lodash-es';
import { stringify } from 'qs';
import { CLErrors } from 'typings';

import { API_PATH } from 'containers/App/constants';

import { queryClient } from 'utils/cl-react-query/queryClient';
import { handleBlockedUserError } from 'utils/errorUtils';
import { baseReportTags, reportError } from 'utils/loggingUtils';

// FETCHER

type Path = `/${string}`;
interface Get {
  path: Path;
  action: 'get';
  queryParams?: Record<string, any>;
  body?: never;
  cacheIndividualItems?: boolean;
  apiPath?: Path;
}
interface Patch {
  path: Path;
  action: 'patch';
  body?: Record<string, any>;
  queryParams?: never;
  cacheIndividualItems?: never;
  apiPath?: Path;
}
interface Put {
  path: Path;
  action: 'put';
  body: Record<string, any>;
  queryParams?: never;
  cacheIndividualItems?: never;
  apiPath?: Path;
}
interface Post {
  path: Path;
  action: 'post';
  body: Record<string, any> | null;
  queryParams?: never;
  cacheIndividualItems?: never;
  apiPath?: Path;
}
interface Delete {
  path: Path;
  action: 'delete';
  body?: Record<string, any> | null;
  queryParams?: never;
  cacheIndividualItems?: never;
  apiPath?: Path;
}

// keepalive lets a request finish after the page unloads.
type FetcherArgs = (Get | Patch | Put | Post | Delete) & {
  keepalive?: boolean;
};

export type BaseData = { id?: string; type: string };

export type BaseResponseData =
  | { data: BaseData; included?: BaseData[] }
  | { data: BaseData[]; included?: BaseData[] };

export class HttpError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const GATEWAY_TIMEOUT = 'Gateway timeout';
const INVALID_JSON = 'Unsupported case. No valid JSON.';

// The status and method are tags so the issue can be broken down by them.
// The path goes in the context because it holds ids. The fingerprint keeps
// one issue per message: by default Sentry groups by stack trace, which
// includes the caller, so every caller would get its own issue.
const reportResponse = (
  message: string,
  status: number,
  method: string,
  path: Path
) => {
  withScope((scope) => {
    scope.setTags({
      ...baseReportTags(),
      http_status: status,
      http_method: method,
    });
    scope.setContext('api_request', { path });
    scope.setFingerprint([message]);
    captureMessage(message);
  });
};

// The fetcher reports a gateway timeout itself, so the error it throws
// doesn't need reporting again when a caller leaves it unhandled.
export const isGatewayTimeout = (error: unknown) =>
  error instanceof HttpError && error.status === 504;

function fetcher<TResponseData extends BaseResponseData | null>(
  args: FetcherArgs
): FetcherArgs['action'] extends 'delete' ? null : Promise<TResponseData>;

/**
 * @param cacheIndividualItems : When set to true, if the API response returns an array of items, these items will individually be added to the cache in addition to the whole request.
 * If the API response returns resources in the `included` array, these will also be added to the cache as individual items.
 * Defaults to true.
 */

/**
 *
 * @param apiPath : The path to the API. Defaults to '/web_api/v1'. If the API path is different it should be passed as an argument.
 */
async function fetcher({
  path,
  action,
  body,
  queryParams,
  cacheIndividualItems = true,
  apiPath = API_PATH as Path,
  keepalive,
}) {
  const methodMap = {
    get: 'GET',
    patch: 'PATCH',
    post: 'POST',
    delete: 'DELETE',
    put: 'PUT',
  };
  // Remove query parameters that have an empty value from query object in order to keep
  // sanitization behaviour consistent current and previous data-fetchign setup
  const relevantQueryParams = omitBy(
    queryParams,
    (value) => isNil(value) || value === ''
  );

  // TODO: Fix this the next time the file is edited.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  const requestQueryParams = relevantQueryParams
    ? stringify(relevantQueryParams, {
        arrayFormat: 'brackets',
        addQueryPrefix: true,
      })
    : '';

  const response = await fetch(`${apiPath}${path}${requestQueryParams}`, {
    method: methodMap[action],
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include', // Include cookies (session, auth tokens) with all requests
    keepalive,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Return null for scenarios where the back-end response is not valid JSON but the request is successful
  if (
    response.ok &&
    (action === 'delete' ||
      (response.status !== 200 && response.status !== 201))
  ) {
    return null;
  }

  let data: BaseResponseData;

  try {
    data = await response.json();
  } catch (e) {
    if (
      action === 'post' &&
      (response.status === 201 || response.status === 200)
    ) {
      return null;
    }

    if (response.status === 504) {
      reportResponse(GATEWAY_TIMEOUT, 504, methodMap[action], path);
      throw new HttpError(GATEWAY_TIMEOUT, 504);
    }

    if (path === '/users/me') {
      return null;
    }

    if (response.status === 204) {
      // No content
      return null;
    }

    // A SyntaxError means the body arrived but isn't JSON, or is empty. Any
    // other error means it never fully arrived (page closed, connection
    // dropped): a network problem, not an API bug.
    const isInvalidJson = e instanceof SyntaxError;
    // A bodiless 401 or 404 is expected, mostly from crawlers.
    const isExpectedStatus = response.status === 401 || response.status === 404;
    if (isInvalidJson && !isExpectedStatus) {
      reportResponse(INVALID_JSON, response.status, methodMap[action], path);
    }
    throw new HttpError(INVALID_JSON, response.status);
  }

  if (!response.ok) {
    // Error bodies don't have the success shape.
    const body: unknown = data;
    const error = body as CLErrors;
    handleBlockedUserError(response.status, error);

    // A missing record's 404 body is a bare string (the exception message) or
    // empty (the users controller returns `null`).
    // Unknown routes return a non-empty object, so wrong API paths are still
    // reported.
    const isMissingRecord =
      response.status === 404 && (typeof body === 'string' || isEmpty(body));
    const hasErrors =
      typeof body === 'object' && body !== null && 'errors' in body;
    if (!hasErrors && !isMissingRecord) {
      reportError(data);
    }

    throw error;
  } else {
    // TODO: Fix this the next time the file is edited.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (data) {
      if (isArray(data.data)) {
        if (cacheIndividualItems) {
          data.data.forEach((entry) => {
            if (entry.id) {
              queryClient.setQueryData(
                [
                  {
                    type: entry.type,
                    parameters: { id: entry.id },
                    operation: 'item',
                  },
                ],
                () => ({ data: entry })
              );
            }
          });
        }
      } else if (action === 'get' || action === 'post' || action === 'patch') {
        if (data.data.id) {
          queryClient.setQueryData(
            [
              {
                type: data.data.type,
                parameters: { id: data.data.id },
                operation: 'item',
              },
            ],
            () => ({ data: data.data })
          );
        }
      }
      if (data.included) {
        if (cacheIndividualItems) {
          data.included.forEach((entry) => {
            if (entry.id) {
              queryClient.setQueryData(
                [
                  {
                    type: entry.type,
                    parameters: { id: entry.id },
                    operation: 'item',
                  },
                ],
                () => ({ data: entry })
              );
            }
          });
        }
      }
    }
  }

  // TODO: Fix this the next time the file is edited.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!data) return null;
  return data;
}

export default fetcher;
