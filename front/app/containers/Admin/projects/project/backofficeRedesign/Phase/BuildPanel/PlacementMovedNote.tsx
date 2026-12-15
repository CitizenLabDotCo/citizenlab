import React from 'react';

import Text from 'design-system/Text';

import { IPhaseData } from 'api/phases/types';
import useSubmissionCount from 'api/submission_count/useSubmissionCount';

import messages from 'containers/Admin/projects/_shared/components/PhasePlacement/messages';
import projectPageMessages from 'containers/Admin/projects/project/projectPage/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './BuildPanel.module.css';

interface Props {
  phase: IPhaseData;
}

// The line under the placement choices that says what a move just did.
const PlacementMovedNote = ({ phase }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const { placement_type, start_at, end_at } = phase.attributes;
  const toSpotlight = placement_type === 'standalone';
  const { data: submissionCount } = useSubmissionCount({
    phaseId: toSpotlight ? phase.id : undefined,
  });

  const longDate = (date: string) => formatDate(date, { dateStyle: 'long' });
  const dates = end_at
    ? formatMessage(projectPageMessages.phaseDateRange, {
        startDate: longDate(start_at),
        endDate: longDate(end_at),
      })
    : formatMessage(projectPageMessages.phaseOpenEnded, {
        startDate: longDate(start_at),
      });

  if (toSpotlight && !submissionCount) return null;

  return (
    <Text
      variant="small"
      tone="secondary"
      role="status"
      className={styles.placementNote}
    >
      {toSpotlight
        ? formatMessage(messages.movedToSpotlight, {
            count: submissionCount?.data.attributes.totalSubmissions ?? 0,
          })
        : formatMessage(messages.movedToTimeline, { dates })}
    </Text>
  );
};

export default PlacementMovedNote;
