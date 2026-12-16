import React, { useEffect, useRef, useState } from 'react';

import {
  Box,
  Text,
  colors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import { snakeCase } from 'lodash-es';
import { FormProvider } from 'react-hook-form';

import useGenerateInputResponsesPdf from 'api/input_responses_pdf/useGenerateInputResponsesPdf';
import useInputResponsesPdfJob from 'api/input_responses_pdf/useInputResponsesPdfJob';
import {
  downloadInputResponsesPdfResult,
  isDownloadableResult,
  isExportInProgressError,
  isPdfExportInProgress,
  resultExpiresAt,
} from 'api/input_responses_pdf/util';
import useInputResponsesPdfEstimate from 'api/input_responses_pdf_estimate/useInputResponsesPdfEstimate';
import useAuthUser from 'api/me/useAuthUser';
import usePhase from 'api/phases/usePhase';

import useLocalize from 'hooks/useLocalize';

import { FormattedMessage } from 'utils/cl-intl';

import ContentSettings from './components/ContentSettings';
import CoverPageSettings from './components/CoverPageSettings';
import SectionLabel from './components/SectionLabel';
import CoverPreview from './CoverPreview';
import messages from './messages';
import PdfExportReady from './PdfExportReady';
import PdfExportStatus from './PdfExportStatus';
import PdfSizeEstimate from './PdfSizeEstimate';
import ResponseExportModal from './ResponseExportModal';
import useCoverForm from './useCoverForm';
import useFieldRedaction from './useFieldRedaction';

type Props = {
  projectId: string;
  phaseId: string;
  opened: boolean;
  onClose: () => void;
  // The other exports, offered when the PDF gets very long.
  onOpenResultsSummary?: () => void;
  onOpenXlsxExport: () => void;
};

// PDF flavour of the responses export: the shared shell plus the cover page
// settings and live preview.
//
// Unlike the xlsx export, the PDF is rendered by a background job (it takes
// minutes for large phases). Generating starts the job; this modal then drives
// its state off the polled job tracker — so reopening the modal picks an
// ongoing export back up — and downloads the PDF when the job completes.
const InputPdfExportModal = ({
  projectId,
  phaseId,
  opened,
  onClose,
  onOpenResultsSummary,
  onOpenXlsxExport,
}: Props) => {
  const localize = useLocalize();
  const { data: authUser } = useAuthUser();
  const { data: phase } = usePhase(phaseId);
  const { methods, cover } = useCoverForm({ phaseId, projectId });
  const fieldRedaction = useFieldRedaction(phaseId);
  const [hideUnanswered, setHideUnanswered] = useState(true);
  const { data: jobs, isLoading: isLoadingJobs } =
    useInputResponsesPdfJob(phaseId);
  const latestJob = jobs?.data[0];
  const jobInProgress = isPdfExportInProgress(latestJob);
  const { data: estimate, isEstimating } = useInputResponsesPdfEstimate(
    {
      phaseId,
      redactedFieldKeys: fieldRedaction.redactedFieldKeys,
      hideUnanswered,
    },
    // Wait for the default field selection, or the first estimate is wasted.
    // Skip it while an export runs: the status replaces it, and the sample
    // render would queue behind the export on the shared Gotenberg.
    {
      enabled:
        !fieldRedaction.isLoading &&
        !fieldRedaction.isError &&
        !isLoadingJobs &&
        !jobInProgress,
    }
  );
  const { mutateAsync: generatePdf } = useGenerateInputResponsesPdf();

  // Job whose completion triggers the download; picked up from the polled
  // jobs query (fetcher does not parse the generate response's 202 body).
  const [trackedJobId, setTrackedJobId] = useState<string | null>(null);
  const [jobFailed, setJobFailed] = useState(false);
  // Set while the tracked job's result downloads by itself, so it is not
  // offered again as a ready export in the meantime.
  const [isAutoDownloading, setIsAutoDownloading] = useState(false);
  // Newest job id at Generate-click time: the started job is adopted as the
  // first different id, even if it is first observed already completed.
  const awaitingJobRef = useRef<{ prevJobId: string | null } | null>(null);

  // A job this modal tracks downloads by itself when it completes.
  const readyJob =
    !trackedJobId &&
    !isAutoDownloading &&
    isDownloadableResult(latestJob, authUser?.data.id)
      ? latestJob
      : undefined;
  const readyJobExpiresAt = readyJob && resultExpiresAt(readyJob);

  const phaseTitle = phase
    ? localize(phase.data.attributes.title_multiloc)
    : '';
  const baseFileName =
    snakeCase(`input responses ${phaseTitle}`) || 'input_responses';

  // Track the job started from this modal, or resume one found running
  // (e.g. after reopening the modal mid-export).
  useEffect(() => {
    if (!latestJob) return;

    const awaiting = awaitingJobRef.current;
    if (awaiting) {
      if (latestJob.id !== awaiting.prevJobId) {
        awaitingJobRef.current = null;
        setTrackedJobId(latestJob.id);
      }
      return;
    }

    if (jobInProgress) {
      setTrackedJobId(latestJob.id);
    }
  }, [jobInProgress, latestJob]);

  // When the tracked job completes, download the result — or surface the
  // failure (the tracker exposes the job errors).
  useEffect(() => {
    if (!trackedJobId || latestJob?.id !== trackedJobId) return;
    if (latestJob.attributes.completed_at === null) return;

    setTrackedJobId(null);

    const failed =
      latestJob.attributes.error_count > 0 ||
      latestJob.attributes.errors.length > 0;
    if (failed) {
      setJobFailed(true);
      return;
    }

    // Only the admin who started the export (and reviewed/consented) may
    // download it; the backend enforces this too.
    const ownerId = latestJob.relationships.owner.data?.id;
    if (!authUser || ownerId !== authUser.data.id) return;

    setIsAutoDownloading(true);
    downloadInputResponsesPdfResult({
      phaseId,
      jobId: latestJob.id,
      baseFileName,
    })
      .then(onClose)
      .catch(() => setJobFailed(true))
      .finally(() => setIsAutoDownloading(false));
  }, [trackedJobId, latestJob, phaseId, baseFileName, onClose, authUser]);

  const handleGenerate = async ({
    redactedFieldKeys,
  }: {
    redactedFieldKeys: string[];
  }) => {
    setJobFailed(false);
    awaitingJobRef.current = { prevJobId: latestJob?.id ?? null };
    try {
      await generatePdf({ phaseId, cover, redactedFieldKeys, hideUnanswered });
    } catch (error) {
      awaitingJobRef.current = null;
      // An export is already running; the invalidated poll surfaces it instead.
      if (!isExportInProgressError(error)) throw error;
    }
  };

  return (
    <FormProvider {...methods}>
      <ResponseExportModal
        fieldRedaction={fieldRedaction}
        opened={opened}
        onClose={onClose}
        title={<FormattedMessage {...messages.pdfPageTitle} />}
        onGenerate={handleGenerate}
        closeOnGenerate={false}
        generateDisabled={jobInProgress}
        statusSlot={
          jobInProgress ? (
            <PdfExportStatus job={latestJob} />
          ) : (
            <>
              {jobFailed && (
                <Text color="red600" mt="0px" mb="8px" fontSize="s">
                  <FormattedMessage {...messages.exportError} />
                </Text>
              )}
              {readyJob && readyJobExpiresAt && (
                <PdfExportReady
                  expiresAt={readyJobExpiresAt}
                  onDownload={() =>
                    downloadInputResponsesPdfResult({
                      phaseId,
                      jobId: readyJob.id,
                      baseFileName,
                    })
                  }
                />
              )}
              <PdfSizeEstimate
                estimate={estimate}
                isLoading={isEstimating}
                onOpenResultsSummary={onOpenResultsSummary}
                onOpenXlsxExport={onOpenXlsxExport}
              />
            </>
          )
        }
        settingsSlot={
          <>
            <CoverPageSettings />
            <ContentSettings
              hideUnanswered={hideUnanswered}
              onHideUnansweredChange={setHideUnanswered}
            />
          </>
        }
        previewSlot={
          <>
            <SectionLabel>
              <FormattedMessage {...messages.previewLabel} />
            </SectionLabel>
            <Box
              flex="1 1 0"
              minHeight="0"
              display="flex"
              justifyContent="center"
            >
              <Box
                border={`1px solid ${colors.borderLight}`}
                borderRadius={stylingConsts.borderRadius}
                overflow="hidden"
                h="100%"
                style={{ aspectRatio: '210 / 297', maxWidth: '100%' }}
              >
                <CoverPreview cover={cover} phaseId={phaseId} />
              </Box>
            </Box>
          </>
        }
      />
    </FormProvider>
  );
};

export default InputPdfExportModal;
