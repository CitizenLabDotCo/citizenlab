import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { PhaseDateError } from './utils';

// The message for a date error of a phase. The date it names is when the
// other phase starts or ends, in the caller's format.
const usePhaseDateErrorText = (
  phase: IPhaseData,
  formatBoundary: (date: string) => string
) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { start_at } = phase.attributes;

  return (error: PhaseDateError) => {
    switch (error.type) {
      case 'startRequired':
        return formatMessage(messages.startRequired);
      case 'endInvalid':
        return formatMessage(messages.endInvalid);
      case 'endBeforeStart':
        return formatMessage(messages.endBeforeStart);
      case 'durationTooShort':
        return formatMessage(messages.durationTooShort);
    }

    const phaseName = localize(error.phase.attributes.title_multiloc);
    const otherStart = error.phase.attributes.start_at;
    const otherEnd = error.phase.attributes.end_at;

    if (error.type === 'endRequired') {
      return formatMessage(messages.endRequired2, {
        phaseName,
        date: formatBoundary(otherStart),
      });
    }
    if (Date.parse(start_at) < Date.parse(otherStart)) {
      return formatMessage(messages.overlapEndBefore, {
        phaseName,
        date: formatBoundary(otherStart),
      });
    }
    if (otherEnd) {
      return formatMessage(messages.overlapStartAfter, {
        phaseName,
        date: formatBoundary(otherEnd),
      });
    }
    return formatMessage(messages.overlapOpenEnded, { phaseName });
  };
};

export default usePhaseDateErrorText;
