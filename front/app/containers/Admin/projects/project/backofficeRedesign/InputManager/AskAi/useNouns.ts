import inputTermMessages from 'containers/Admin/projects/project/inputTerm/messages';

import { useIntl } from 'utils/cl-intl';

// The input term in lower case, for a noun inside a sentence: "idea", "ideas".
const useNouns = (inputTerm: string) => {
  const { formatMessage } = useIntl();

  return {
    noun: formatMessage(inputTermMessages.singular, { term: inputTerm }),
    nouns: formatMessage(inputTermMessages.plural, { term: inputTerm }),
  };
};

export default useNouns;
