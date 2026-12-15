import { IIdeaData } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { spamReasonLabels } from './spam';

/** Why the input is likely spam, as one sentence. Undefined when it is not. */
const useLikelySpamReasons = (idea: IIdeaData) => {
  const { formatMessage, formatList } = useIntl();
  const { likely_spam, spam_reasons } = idea.attributes;

  if (!likely_spam) return undefined;

  const reasons = spamReasonLabels(spam_reasons).map((label) =>
    formatMessage(label)
  );
  return reasons.length > 0
    ? formatMessage(messages.likelySpamReasons, {
        reasons: formatList(reasons, { type: 'conjunction' }),
      })
    : formatMessage(messages.likelySpam);
};

export default useLikelySpamReasons;
