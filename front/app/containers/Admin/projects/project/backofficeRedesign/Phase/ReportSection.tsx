import React, { useState } from 'react';

import { router } from 'routes';

import Button from 'design-system/Button';

import { IPhaseData } from 'api/phases/types';
import useReport from 'api/reports/useReport';
import useReportBuilderEnabled from 'api/reports/useReportBuilderEnabled';

import useLocale from 'hooks/useLocale';

import messages from 'containers/Admin/projects/project/information/ReportTab/messages';
import topBarMessages from 'containers/Admin/reporting/components/ReportBuilder/TopBar/messages';
import reportRowMessages from 'containers/Admin/reporting/components/ReportBuilderPage/ReportRow/messages';

import { useIntl } from 'utils/cl-intl';

import AddReportModal from './AddReportModal';
import PanelField from './BuildPanel/PanelField';
import phaseMessages from './messages';
import styles from './ReportSection.module.css';
import 'design-system/tokens.css';

interface Props {
  projectId: string;
  phase: IPhaseData;
}

const ReportSection = ({ projectId, phase }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const [createOpened, setCreateOpened] = useState(false);
  const reportId = phase.relationships.report?.data?.id;
  const { data: report } = useReport(reportId);
  const reportBuilderEnabled = useReportBuilderEnabled();

  if (!reportBuilderEnabled) return null;

  if (!reportId) {
    return (
      <>
        <PanelField
          label={formatMessage(messages.report)}
          hasButtons
          action={
            <div className={styles.actions}>
              <Button
                variant="secondary"
                disabledReason={formatMessage(phaseMessages.addReportFirst)}
              >
                {formatMessage(topBarMessages.download)}
              </Button>
              <Button
                id="e2e-create-report-button"
                variant="primary"
                icon="plus-16"
                onPress={() => setCreateOpened(true)}
              >
                {formatMessage(phaseMessages.addReport)}
              </Button>
            </div>
          }
        />
        {/* Mounted only while open, so each time starts afresh. */}
        {createOpened && (
          <AddReportModal
            projectId={projectId}
            phaseId={phase.id}
            opened
            onClose={() => setCreateOpened(false)}
          />
        )}
      </>
    );
  }

  const canEdit =
    !!report?.data.attributes.action_descriptors.editing_report.enabled;

  return (
    <PanelField
      label={formatMessage(messages.report)}
      hasButtons
      action={
        <div className={styles.actions}>
          <Button
            variant="secondary"
            onPress={() =>
              window.open(
                `/admin/reporting/report-builder/${reportId}/print`,
                '_blank',
                'noreferrer'
              )
            }
          >
            {formatMessage(topBarMessages.download)}
          </Button>
          <Button
            variant="secondary"
            isDisabled={!canEdit}
            disabledReason={
              report && !canEdit
                ? formatMessage(reportRowMessages.cannotEditReport)
                : undefined
            }
            // Through the router, so the guard can ask about unsaved changes.
            onPress={() =>
              router.navigate({
                to: '/$locale/admin/reporting/report-builder/$reportId/editor',
                params: { locale, reportId },
              })
            }
          >
            {formatMessage(phaseMessages.editReport)}
          </Button>
        </div>
      }
    />
  );
};

export default ReportSection;
