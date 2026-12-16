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
