import { HttpError } from 'utils/cl-react-query/fetcher';

// A request that never reached the platform (no connection: fetch throws a
// TypeError) or that the platform refused because the session ended.
const isConnectionError = (error: unknown) =>
  error instanceof TypeError ||
  (error instanceof HttpError && error.status === 401) ||
  !navigator.onLine;

export default isConnectionError;
