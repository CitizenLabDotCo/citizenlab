import React, { ReactNode, useState } from 'react';

import Disclosure from 'design-system/Disclosure';

import { IIdeaStatusData } from 'api/idea_statuses/types';
import { IPhaseData } from 'api/phases/types';
import { IProjectData } from 'api/projects/types';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';

import listInsightsMessages from '../../ListInsights/messages';
import useListInsightsNavigation from '../../ListInsights/useListInsightsNavigation';
import InputImporterModal from '../../Phase/BuildPanel/BuildFields/MethodSection/VotingOptionsSection/InputImporterModal';
import ChannelsCard from '../Channels/ChannelsCard';
import messages from '../messages';
import { ManagerFilters, SetFilters } from '../useManagerParams';
import { PhaseCounts } from '../usePhaseCounts';

import AutoShareResults from './AutoShareResults';
import Card from './Card';
import ExportRow from './ExportRow';
import InputStats from './InputStats';
import OfflineVotesModal from './OfflineVotesModal';
import styles from './SideColumn.module.css';
import 'design-system/tokens.css';

interface Props {
  type: ManagerType;
  project: IProjectData;
  phase: IPhaseData;
  counts: PhaseCounts | undefined;
  countsFailed: boolean;
  onRetryCounts: () => void;
  statuses: IIdeaStatusData[];
  selectedIds: string[];
  filters: ManagerFilters;
  setFilters: SetFilters;
  // The Auto-tag card, where AI analysis is available.
  autoTag?: ReactNode;
  // The counts that do not filter the list, under the other stats: the bin
  // and the messages to review.
  extraStats?: ReactNode;
}

const SideColumn = ({
  type,
  project,
  phase,
  counts,
  countsFailed,
  onRetryCounts,
  statuses,
  selectedIds,
  filters,
  setFilters,
  autoTag,
  extraStats,
}: Props) => {
  const isVoting = phase.attributes.participation_method === 'voting';
  const { formatMessage } = useIntl();
  // Budget allocation counts picks, not votes.
  const addOfflineLabel = formatMessage(
    phase.attributes.voting_method === 'budgeting'
      ? messages.addOfflinePicks
      : messages.addOfflineVotes
  );
  const [offlineOpened, setOfflineOpened] = useState(false);
  const [importOpened, setImportOpened] = useState(false);
  const { openInsights } = useListInsightsNavigation(phase);
  const openInInsights = openInsights && (
    <Disclosure
      header="button"
      title={formatMessage(listInsightsMessages.openInInsights)}
      actionIcon="file-chart-column-16"
      onPress={openInsights}
    />
  );
  const exports = (
    <ExportRow type={type} projectId={project.id} selectedIds={selectedIds} />
  );

  return (
    <>
      <InputStats
        type={type}
        phase={phase}
        counts={counts}
        countsFailed={countsFailed}
        onRetryCounts={onRetryCounts}
        statuses={statuses}
        filters={filters}
        setFilters={setFilters}
        extraRow={extraStats}
      />
      {isVoting ? (
        <Card fillHeight={false}>
          <div
            className={`${styles.actions} intercom-product-tour-manage-actions`}
          >
            <Disclosure
              header="button"
              title={addOfflineLabel}
              actionIcon="plus-16"
              onPress={() => setOfflineOpened(true)}
            />
            <Disclosure
              header="button"
              title={formatMessage(messages.importOptions)}
              actionIcon="upload-16"
              onPress={() => setImportOpened(true)}
            />
            {openInInsights}
            {exports}
          </div>
        </Card>
      ) : (
        <Card fillHeight>
          {autoTag}
          <ChannelsCard phase={phase} />
        </Card>
      )}
      {offlineOpened && (
        <OfflineVotesModal
          title={addOfflineLabel}
          phase={phase}
          onClose={() => setOfflineOpened(false)}
        />
      )}
      {isVoting && (
        <InputImporterModal
          projectId={project.id}
          phaseId={phase.id}
          opened={importOpened}
          onClose={() => setImportOpened(false)}
        />
      )}
      {isVoting && <AutoShareResults phase={phase} />}
    </>
  );
};

export default SideColumn;
