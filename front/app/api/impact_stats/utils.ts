import { HttpError } from 'utils/cl-react-query/fetcher';

import { ImpactStatsProblem } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const hasErrorKey = (body: unknown, key: string) => {
  if (!isRecord(body) || !isRecord(body.errors)) return false;
  const { base } = body.errors;
  return (
    Array.isArray(base) &&
    base.some((item) => isRecord(item) && item.error === key)
  );
};

// The fetcher throws the response body, not the status. A missing record's 404 body is a
// bare string; the feature being off is a 401 with this error key; a body that is not
// JSON comes as an HttpError with the status.
export const toImpactStatsProblem = (error: unknown): ImpactStatsProblem => {
  if (typeof error === 'string') return 'not_found';
  if (error instanceof HttpError) {
    if (error.status === 404) return 'not_found';
    if (error.status === 401) return 'feature_off';
  }
  if (hasErrorKey(error, 'themed_widgets_disabled')) return 'feature_off';
  return 'failed';
};

const REFETCH_DELAY_MS = 5000;
const MAX_REFETCHES = 2;

// While another request counts again, ask once more a little later, at most twice: the
// figures shown meanwhile are the previous ones, which are still worth showing. Failed
// asks count too, or a failing endpoint would be asked forever.
export const getRefetchDelay = ({
  refreshing,
  dataUpdateCount,
  errorUpdateCount,
}: {
  refreshing: boolean | undefined;
  dataUpdateCount: number;
  errorUpdateCount: number;
}) =>
  refreshing && dataUpdateCount + errorUpdateCount <= MAX_REFETCHES
    ? REFETCH_DELAY_MS
    : false;
