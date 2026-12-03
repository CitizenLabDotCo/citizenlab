import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

const useAnswerLabels = () => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();

  return {
    localize,
    yes: formatMessage(messages.yes),
    no: formatMessage(messages.no),
  };
};

export default useAnswerLabels;
