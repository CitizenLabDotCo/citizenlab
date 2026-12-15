import { IIdeaData } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// Anonymous responses, and those of deleted accounts, have no author name.
const useRespondentName = (response: IIdeaData) => {
  const { formatMessage } = useIntl();

  return response.attributes.author_name ?? formatMessage(messages.anonymous);
};

export default useRespondentName;
