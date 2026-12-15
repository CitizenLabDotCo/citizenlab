import useIdeaById from 'api/ideas/useIdeaById';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// An input as an answer names it: its title, or its number where it has none
// (survey responses). Undefined while it loads.
const useCitedInputTitle = (inputId: string, number: number) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: input } = useIdeaById(inputId);

  if (!input) return undefined;
  return (
    localize(input.data.attributes.title_multiloc) ||
    formatMessage(messages.untitledInput, { number })
  );
};

export default useCitedInputTitle;
