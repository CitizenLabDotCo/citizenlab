import { useState } from 'react';

import { IPhaseData } from 'api/phases/types';
import exportPollResponses from 'api/poll_responses/exportPollResponses';

import useLocalize from 'hooks/useLocalize';

import pollMessages from 'containers/Admin/projects/project/poll/messages';
import pollTracks from 'containers/Admin/projects/project/poll/tracks';

import { trackEventByName } from 'utils/analytics';
import { useIntl } from 'utils/cl-intl';

import getExportFilename from '../../getExportFilename';

// The poll's one-row-per-respondent Excel file, offered in the Insights
// Export menu next to the results summary.
const usePollResponsesExport = (phase: IPhaseData | undefined) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const [isExporting, setIsExporting] = useState(false);

  const exportResponses = async () => {
    if (!phase) return;

    const phaseName = localize(phase.attributes.title_multiloc);
    trackEventByName(pollTracks.clickExportPoll, {
      phaseId: phase.id,
      phaseName,
    });

    setIsExporting(true);
    try {
      await exportPollResponses(
        phase.id,
        `${formatMessage(pollMessages.pollExportFileName)}_${getExportFilename(
          phaseName,
          phase.id
        )}.xlsx`
      );
    } finally {
      setIsExporting(false);
    }
  };

  return { exportResponses, isExporting };
};

export default usePollResponsesExport;
