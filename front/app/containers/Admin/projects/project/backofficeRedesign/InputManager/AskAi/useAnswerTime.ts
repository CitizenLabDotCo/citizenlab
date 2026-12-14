import { useEffect, useState } from 'react';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import messages from './messages';

const MINUTE = 60_000;

// When an answer was made, as "Just now" or "2 hours ago", counting on while
// the chat is open; and the full date and time for its tooltip.
const useAnswerTime = (createdAt: string) => {
  const { formatMessage, formatDate } = useIntl();
  const locale = useLocale();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), MINUTE);
    return () => window.clearInterval(interval);
  }, []);

  const time = Date.parse(createdAt);
  const ago = now - time < MINUTE ? undefined : timeAgo(time, locale);

  return {
    time: ago ?? formatMessage(messages.justNow),
    // For a sentence that puts the time in lower case.
    isJustNow: ago === undefined,
    fullTime: formatDate(time, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
};

export default useAnswerTime;
