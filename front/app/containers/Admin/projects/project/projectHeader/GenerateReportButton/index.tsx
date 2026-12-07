import React, { useEffect, useRef } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useQueryClient } from '@tanstack/react-query';

import useProjectById from 'api/projects/useProjectById';
import useCancelReportGeneration from 'api/report_generation/useCancelReportGeneration';
import useGenerateReport from 'api/report_generation/useGenerateReport';
import useReportGenerationJob from 'api/report_generation/useReportGenerationJob';
import {
  isReportGenerationInProgress,
  reportGenerationFailed,
} from 'api/report_generation/util';
import reportLayoutKeys from 'api/report_layout/keys';
import useReportLayout from 'api/report_layout/useReportLayout';
import useAddReport from 'api/reports/useAddReport';

import useFeatureFlag from 'hooks/useFeatureFlag';

import ButtonWithLink from 'components/UI/ButtonWithLink';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import ReportsDropdown from './ReportsDropdown';

interface Props {
  projectId: string;
  reportId?: string;
}

// The project's reports in the header: it writes one, shows the run while it lasts,
// and afterwards opens what the project has and offers to write another.
const GenerateReportButton = ({
  projectId,
  reportId: projectReportId,
}: Props) => {
  const llmReportingEnabled = useFeatureFlag({ name: 'llm_reporting' });
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const {
    mutate: addReport,
    isPending: creating,
    data: addedReport,
  } = useAddReport();
  const {
    data: project,
    refetch: refetchProject,
    isFetching: fetchingProject,
  } = useProjectById(projectId);

  // A report this button has just made comes first: the project names it only once
  // fetched again, and may name an older one, while the run to follow is this one.
  // It gives way once the project has been read and does not list it — a report
  // deleted elsewhere would otherwise be followed until this button leaves the page.
  const createdId = addedReport?.data.id;
  const projectReports = project?.data.relationships.reports?.data;
  const createdStillExists =
    createdId !== undefined &&
    (projectReports === undefined ||
      projectReports.some(({ id }) => id === createdId));
  const reportId =
    (createdStillExists ? createdId : undefined) ?? projectReportId;
  const { mutate: generateReport, isPending: starting } = useGenerateReport();
  const { mutate: cancelGeneration, isPending: stopping } =
    useCancelReportGeneration();
  const { data: jobs } = useReportGenerationJob(reportId, {
    enabled: llmReportingEnabled,
  });
  const { data: layout, isLoading: loadingLayout } = useReportLayout(
    llmReportingEnabled ? reportId : undefined
  );

  const job = jobs?.data[0];
  const running = isReportGenerationInProgress(job);
  const failed = reportGenerationFailed(job);

  // The run writes the layout on the server, which no query here can notice, and
  // layouts are cached indefinitely. Without this the button keeps reading the empty
  // copy it fetched before the run and goes on offering to generate a finished report.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (wasRunning.current && !running) {
      queryClient.invalidateQueries({
        queryKey: reportLayoutKeys.item({ id: reportId }),
      });
    }
    wasRunning.current = running;
  }, [running, reportId, queryClient]);

  if (!llmReportingEnabled) return null;

  // A report row exists from the moment someone asks for one, and is left empty if
  // the run failed or never ran — so what decides the button is whether the report
  // has content, not whether it exists.
  const hasContent =
    Object.keys(layout?.data.attributes.craftjs_json ?? {}).length > 0;

  const generate = (id: string) => generateReport({ reportId: id });

  const addAndGenerate = () =>
    addReport(
      { project_id: projectId },
      { onSuccess: (report) => generate(report.data.id) }
    );

  // The cached project may predate a report someone else made, and a second report
  // would be accepted along with a second paid run.
  const createAndGenerate = async () => {
    const { data: project, isError } = await refetchProject();
    if (isError || !project || project.data.relationships.report?.data) return;

    addAndGenerate();
  };

  // Wait for the layout before deciding: until it is read there is no telling
  // whether this report has content, and guessing wrong offers to overwrite a
  // finished one.
  const settled = !running && !loadingLayout;
  const writtenReportId =
    settled && hasContent && !failed ? reportId : undefined;

  // Every report but the one being followed, which is open only once it is known to
  // have been written. The others were written before it, so a run on a new report
  // leaves them there to open, and a report left empty offers nothing.
  const openableReportIds = (projectReports ?? [])
    .map(({ id }) => id)
    .filter((id) => id !== reportId || id === writtenReportId);
  const [firstOpenable] = openableReportIds;

  // Starting a run, waiting for it and reading the layout all keep the generate
  // button's shape and label, and only the spinner inside it changes.
  const busy =
    running || creating || starting || loadingLayout || fetchingProject;

  return (
    <Box display="flex" alignItems="center" gap="4px">
      <ButtonWithLink
        buttonStyle="secondary-outlined"
        icon="stars"
        size="s"
        padding="4px 8px"
        processing={busy}
        disabled={busy}
        onClick={() => {
          // A written report is left alone: asking again adds a report rather than
          // overwriting the one the project already shows.
          if (writtenReportId) {
            addAndGenerate();
            return;
          }

          if (reportId) {
            generate(reportId);
            return;
          }

          createAndGenerate();
        }}
      >
        {formatMessage(messages.generateReport)}
      </ButtonWithLink>
      {firstOpenable &&
        (openableReportIds.length > 1 ? (
          <ReportsDropdown reportIds={openableReportIds} />
        ) : (
          <ButtonWithLink
            to="/admin/reporting/report-builder/$reportId/editor"
            params={{ reportId: firstOpenable }}
            buttonStyle="secondary-outlined"
            size="s"
            padding="4px 8px"
          >
            {formatMessage(messages.openReport)}
          </ButtonWithLink>
        ))}
      {/* The run keeps going until the loop reads the flag between rounds, so the
          button stays while the tracker still says running. */}
      {running && reportId && (
        <ButtonWithLink
          buttonStyle="text"
          size="s"
          padding="4px 8px"
          processing={stopping}
          disabled={stopping}
          onClick={() => cancelGeneration({ reportId })}
        >
          {formatMessage(messages.stopGenerating)}
        </ButtonWithLink>
      )}
    </Box>
  );
};

export default GenerateReportButton;
