import { CONTENT_BUILDER_ERROR_EVENT } from 'components/admin/ContentBuilder/constants';

import eventEmitter from 'utils/eventEmitter';

import { isSafeUrl } from '../link';

// One report for every link of the widget: a report per link would let a valid link clear
// the error of another. Save stays blocked while any of them is invalid.
export const reportLinkErrors = (
  nodeId: string,
  urls: (string | undefined)[]
) =>
  eventEmitter.emit(CONTENT_BUILDER_ERROR_EVENT, {
    [nodeId]: { hasError: urls.some((url) => !!url && !isSafeUrl(url)) },
  });
