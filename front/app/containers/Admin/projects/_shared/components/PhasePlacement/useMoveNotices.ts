import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import messages from './messages';
import { PhasePlacementMove } from './usePhasePlacementMove';

// What else changes when the survey moves, one line per consequence.
const useMoveNotices = (
  phase: IPhaseData,
  placementMove: PhasePlacementMove
) => {
  const { formatMessage, formatDate } = useIntl();
  const localize = useLocalize();
  const { toTimelineCheck, toSpotlightCheck, shownOnProjectPage } =
    placementMove;
  const { start_at, end_at } = phase.attributes;
  const { data: appConfiguration } = useAppConfiguration();
  // In the platform's time zone, like the dates in the modal.
  const timeZone = appConfiguration?.data.attributes.settings.core.timezone;
  const longDate = (date: string) =>
    formatDate(date, { dateStyle: 'long', timeZone });

  const notices: string[] = [];
  const addNotice = (
    message: MessageDescriptor,
    values?: Record<string, string>
  ) => notices.push(formatMessage(message, values));

  if (toTimelineCheck) {
    if (shownOnProjectPage) addNotice(messages.widgetRemoved);
    if (toTimelineCheck.renumbersLaterPhases) {
      addNotice(messages.laterPhasesRenumbered);
    }
  }

  if (toSpotlightCheck) {
    addNotice(messages.timelinePageRemoved);
    if (toSpotlightCheck.renumbersLaterPhases) {
      addNotice(messages.laterPhasesRenumbered);
    }
    if (toSpotlightCheck.leavesGap && end_at) {
      addNotice(messages.timelineGap, {
        from: longDate(start_at),
        to: longDate(end_at),
      });
    }
    const { newLastPhase } = toSpotlightCheck;
    if (newLastPhase?.attributes.end_at) {
      addNotice(messages.newLastPhase, {
        phaseName: localize(newLastPhase.attributes.title_multiloc),
        date: longDate(newLastPhase.attributes.end_at),
      });
    }
    if (toSpotlightCheck.ended) addNotice(messages.endedSurveyHidden);
  }

  return notices;
};

export default useMoveNotices;
