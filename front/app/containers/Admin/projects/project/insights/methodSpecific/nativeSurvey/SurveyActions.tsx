import React, { useState } from 'react';

import {
  Box,
  Spinner,
  Button,
  Dropdown,
  colors,
  Text,
  Badge,
} from '@citizenlab/cl2-component-library';
import { useRouter } from '@tanstack/react-router';
import { stringify } from 'qs';

import AlertDialog from 'design-system/AlertDialog';
import DsBadge from 'design-system/Badge';
import DsButton from 'design-system/Button';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';
import DsModal from 'design-system/Modal';
import DsSpinner from 'design-system/Spinner';

import useAddAnalysis from 'api/analyses/useAddAnalysis';
import useAnalyses from 'api/analyses/useAnalyses';
import useUpdateAnalysis from 'api/analyses/useUpdateAnalysis';
import useRawCustomFields from 'api/custom_fields/useRawCustomFields';
import { IPhaseData } from 'api/phases/types';
import useUpdatePhase from 'api/phases/useUpdatePhase';
import useProjectById from 'api/projects/useProjectById';
import useFormSubmissionCount from 'api/submission_count/useSubmissionCount';
import useDeleteSurveyResults from 'api/survey_results/useDeleteSurveyResults';

import useLocale from 'hooks/useLocale';
import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import { offlineImports } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/channels';
import PaperFormImport from 'containers/Admin/projects/project/backofficeRedesign/InputManager/SideColumn/PaperFormImport';
import useListInsightsNavigation from 'containers/Admin/projects/project/backofficeRedesign/ListInsights/useListInsightsNavigation';
import projectFilesMessages from 'containers/Admin/projects/project/files/components/messages';
import useInputResponseExport from 'containers/Admin/projects/project/inputResponseExport/useInputResponseExport';

import DeleteModal from 'components/admin/SurveyDeleteModal/SurveyDeleteModal';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import typedDeleteConfirmationMessages from 'components/UI/TypedDeleteConfirmationModal/messages';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { getFormActionsConfig } from 'utils/configs/formActionsConfig/utils';
import { captureAllMapScreenshots } from 'utils/mapViewRegistry';

import messages from '../../messages';
import { usePdfExportContext } from '../../pdf/PdfExportContext';
import wordMessages from '../../word/messages';
import { useWordExportContext } from '../../word/WordExportContext';

import ExportDropdownItem from './components/ExportDropdownItem';
import styles from './SurveyActions.module.css';
import 'design-system/tokens.css';

interface Props {
  phase: IPhaseData;
}

const SurveyActions = ({ phase }: Props) => {
  const redesigned = useProjectBackofficeRedesign();
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const router = useRouter();
  const projectId = phase.relationships.project.data.id;
  const phaseId = phase.id;
  const { backToList } = useListInsightsNavigation(phase);
  const {
    openPdfExportModal,
    openXlsxExportModal,
    modal: responseExportModal,
  } = useInputResponseExport({ projectId, phaseId });

  const {
    downloadPdf,
    isDownloading: isDownloadingPdf,
    status: pdfStatus,
    progress: pdfProgress,
    skippedSections: pdfSkippedSections,
  } = usePdfExportContext();
  const {
    downloadWord,
    isDownloadingWord,
    exportStatus,
    exportProgress,
    captureWarnings,
  } = useWordExportContext();

  const { data: project } = useProjectById(projectId);
  const { mutate: updatePhase } = useUpdatePhase();

  const { mutate: deleteFormResults, isPending: isDeletingResults } =
    useDeleteSurveyResults();
  const { data: submissionCount } = useFormSubmissionCount({
    phaseId,
  });

  const { mutate: addAnalysis, isPending: isAddLoading } = useAddAnalysis();
  const { mutate: updateAnalysis, isPending: isUpdateLoading } =
    useUpdateAnalysis();
  const { data: analyses } = useAnalyses({ phaseId });
  const { data: inputCustomFields } = useRawCustomFields({
    projectId,
    phaseId,
  });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDropdownOpened, setDropdownOpened] = useState(false);
  const [importOpened, setImportOpened] = useState(false);
  const offlineImport = offlineImports(phase);

  if (!project || !submissionCount) {
    return null;
  }

  const haveSubmissionsComeIn =
    submissionCount.data.attributes.totalSubmissions > 0;

  const { inputImporterLink } = getFormActionsConfig(
    project.data,
    updatePhase,
    phase
  );

  const inputCustomFieldsIds = inputCustomFields?.data.map(
    (customField) => customField.id
  );

  const mainAnalysis = analyses?.data.find(
    (analysis) => analysis.relationships.main_custom_field?.data === null
  );

  const analysisCustomFieldIds =
    mainAnalysis?.relationships.additional_custom_fields?.data.map(
      (field) => field.id
    ) || [];

  const customFieldsMatchAnalysisAdditionalFields =
    inputCustomFieldsIds &&
    analysisCustomFieldIds.length === inputCustomFieldsIds.length &&
    analysisCustomFieldIds.every((id) => inputCustomFieldsIds.includes(id));

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const deleteResults = () => {
    deleteFormResults(
      { phaseId },
      {
        onSuccess: () => {
          closeDeleteModal();
        },
      }
    );
  };

  const openAnalysis = (analysisId: string) => {
    clHistory.push(
      `/admin/projects/${projectId}/analysis/${analysisId}?${stringify({
        phase_id: phaseId,
      })}`
    );
  };

  const goToAnalysis = () => {
    if (mainAnalysis?.id) {
      if (!customFieldsMatchAnalysisAdditionalFields) {
        updateAnalysis(
          {
            additional_custom_field_ids: inputCustomFieldsIds,
            id: mainAnalysis.id,
          },
          {
            onSuccess: () => {
              openAnalysis(mainAnalysis.id);
            },
          }
        );
      } else {
        openAnalysis(mainAnalysis.id);
      }
    } else {
      addAnalysis(
        {
          phaseId,
          additionalCustomFields: inputCustomFieldsIds,
        },
        {
          onSuccess: (response) => openAnalysis(response.data.id),
        }
      );
    }
  };

  const toggleDropdown = () => {
    setDropdownOpened(!isDropdownOpened);
  };

  const closeDropdown = () => {
    setDropdownOpened(false);
  };

  const openDeleteModal = () => {
    setShowDeleteModal(true);
    setDropdownOpened(false);
  };

  const getPdfStatusText = () => {
    switch (pdfStatus) {
      case 'preparing':
        return formatMessage(wordMessages.exportPreparing);
      case 'capturing':
        return formatMessage(wordMessages.exportCapturing, {
          completed: pdfProgress.completed,
          total: pdfProgress.total,
        });
      case 'generating':
        return formatMessage(wordMessages.exportGenerating);
      default:
        return null;
    }
  };

  const getWordStatusText = () => {
    switch (exportStatus) {
      case 'preparing':
        return formatMessage(wordMessages.exportPreparing);
      case 'capturing':
        return formatMessage(wordMessages.exportCapturing, {
          completed: exportProgress.completed,
          total: exportProgress.total,
        });
      case 'generating':
        return formatMessage(wordMessages.exportGenerating);
      default:
        return null;
    }
  };

  const isAnyDownloading = isDownloadingPdf || isDownloadingWord;
  const exportStatusText =
    (isDownloadingPdf && getPdfStatusText()) ||
    (isDownloadingWord && getWordStatusText()) ||
    null;
  const showCaptureWarning =
    !isAnyDownloading &&
    (pdfSkippedSections.length > 0 || captureWarnings.length > 0);

  const downloadInsightsPdf = async () => {
    await captureAllMapScreenshots();
    downloadPdf();
  };

  const downloadInsightsWord = async () => {
    await captureAllMapScreenshots();
    downloadWord();
  };

  const modals = (
    <>
      {redesigned ? (
        <AlertDialog
          isOpen={showDeleteModal}
          onOpenChange={setShowDeleteModal}
          title={formatMessage(messages.deleteSurveyResults)}
          confirmLabel={formatMessage(messages.deleteSurveyResults)}
          confirmationWord={formatMessage(
            typedDeleteConfirmationMessages.confirmationWordDelete
          )}
          isPending={isDeletingResults}
          onConfirm={deleteResults}
          confirmDataCy="e2e-confirm-delete-survey-results"
        >
          {formatMessage(messages.deleteSurveyResultsDialogText, {
            count: submissionCount.data.attributes.totalSubmissions,
          })}
        </AlertDialog>
      ) : (
        <DeleteModal
          showDeleteModal={showDeleteModal}
          closeDeleteModal={closeDeleteModal}
          deleteResults={deleteResults}
        />
      )}
      {responseExportModal}
    </>
  );

  if (redesigned) {
    return (
      <>
        <div className={styles.panelActions} data-pdf-exclude="true">
          {isAnyDownloading && (
            <DsSpinner aria-label={formatMessage(messages.downloadInsights)} />
          )}
          <DsButton
            variant="quiet"
            href={
              router.buildLocation({
                to: '/$locale/projects/$slug/surveys/new/$phaseId',
                params: { locale, slug: project.data.attributes.slug, phaseId },
              }).href
            }
            target="_blank"
          >
            {formatMessage(messages.newSubmission)}
          </DsButton>
          {/* The same Paper forms / Spreadsheet window as Manage's import,
              as far as the phase's paper form and spreadsheet channels are on. */}
          {(offlineImport.scans || offlineImport.spreadsheet) && (
            <>
              <DsButton icon="upload-16" onPress={() => setImportOpened(true)}>
                {formatMessage(messages.importPaperForm)}
              </DsButton>
              <DsModal
                isOpen={importOpened}
                onOpenChange={setImportOpened}
                title={formatMessage(messages.importPaperForm)}
              >
                <PaperFormImport
                  projectId={projectId}
                  phaseId={phaseId}
                  formType="survey"
                  showScans={offlineImport.scans}
                  showSpreadsheet={offlineImport.spreadsheet}
                />
              </DsModal>
            </>
          )}
          <MenuTrigger>
            <DsButton
              icon="download-16"
              hasMenu
              data-cy="e2e-survey-export-button"
            >
              {formatMessage(messages.exportButton)}
            </DsButton>
            <Menu aria-label={formatMessage(messages.exportButton)}>
              <MenuItem
                icon="download-16"
                onAction={openPdfExportModal}
                data-cy="e2e-export-responses-pdf"
              >
                {formatMessage(messages.exportResponsesToPdf)}
              </MenuItem>
              <MenuItem
                icon="download-16"
                onAction={openXlsxExportModal}
                data-cy="e2e-export-responses-xlsx"
              >
                {formatMessage(messages.exportResponsesToXlsx)}
              </MenuItem>
            </Menu>
          </MenuTrigger>
          {backToList && (
            <DsButton icon="sparkle-16" onPress={backToList}>
              {formatMessage(messages.aiInManage)}
            </DsButton>
          )}
          <MenuTrigger>
            <DsButton icon="download-16" hasMenu isPending={isAnyDownloading}>
              {formatMessage(messages.downloadInsights)}
            </DsButton>
            <Menu aria-label={formatMessage(messages.downloadInsights)}>
              <MenuItem icon="download-16" onAction={downloadInsightsPdf}>
                {formatMessage(messages.downloadInsightsPdf)}
              </MenuItem>
              <MenuItem
                icon="download-16"
                onAction={downloadInsightsWord}
                count={
                  <DsBadge use="note">
                    {formatMessage(projectFilesMessages.beta)}
                  </DsBadge>
                }
              >
                {formatMessage(messages.downloadWord)}
              </MenuItem>
            </Menu>
          </MenuTrigger>
          {haveSubmissionsComeIn && (
            <DsButton
              variant="quiet"
              icon="trash-2-16"
              onPress={openDeleteModal}
              data-cy="e2e-delete-survey-results"
            >
              {formatMessage(messages.deleteSurveyResults)}
            </DsButton>
          )}
          {exportStatusText && (
            <p className={styles.status}>{exportStatusText}</p>
          )}
          {showCaptureWarning && (
            <p className={styles.statusWarning}>
              {formatMessage(wordMessages.exportCaptureWarning)}
            </p>
          )}
        </div>
        {modals}
      </>
    );
  }

  return (
    <>
      <Box
        display="flex"
        flexDirection="column"
        gap="4px"
        alignItems="flex-end"
        data-pdf-exclude="true"
      >
        <Box display="flex" alignItems="center" gap="8px">
          {isAnyDownloading && <Spinner size="24px" />}
          <ButtonWithLink
            to="/projects/$slug/surveys/new/$phaseId"
            params={{ slug: project.data.attributes.slug, phaseId }}
            buttonStyle="text"
            width="auto"
            openLinkInNewTab
          >
            {formatMessage(messages.newSubmission)}
          </ButtonWithLink>
          <ButtonWithLink
            {...inputImporterLink}
            icon="page"
            iconSize="20px"
            buttonStyle="secondary-outlined"
            width="auto"
          >
            {formatMessage(messages.import)}
          </ButtonWithLink>
          <Box position="relative">
            <Button
              icon="download"
              iconSize="20px"
              buttonStyle="secondary-outlined"
              width="auto"
              data-cy="e2e-survey-export-button"
              onClick={toggleDropdown}
            >
              {formatMessage(messages.exportButton)}
            </Button>
            <Dropdown
              opened={isDropdownOpened}
              onClickOutside={closeDropdown}
              className="dropdown"
              width="max-content"
              right="0px"
              top="45px"
              zIndex="10000"
              content={
                <Box style={{ whiteSpace: 'nowrap' }}>
                  <ExportDropdownItem
                    label={formatMessage(messages.exportResponsesToPdf)}
                    onClick={() => {
                      setDropdownOpened(false);
                      openPdfExportModal();
                    }}
                    data-cy="e2e-export-responses-pdf"
                  />
                  <ExportDropdownItem
                    label={formatMessage(messages.exportResponsesToXlsx)}
                    onClick={() => {
                      setDropdownOpened(false);
                      openXlsxExportModal();
                    }}
                    data-cy="e2e-export-responses-xlsx"
                  />
                  <ExportDropdownItem
                    label={formatMessage(messages.downloadInsightsPdf)}
                    onClick={async () => {
                      setDropdownOpened(false);
                      await downloadInsightsPdf();
                    }}
                  />
                  <ExportDropdownItem
                    label={formatMessage(messages.downloadWord)}
                    onClick={async () => {
                      setDropdownOpened(false);
                      await downloadInsightsWord();
                    }}
                    badge={
                      <Badge color={colors.coolGrey600} className="inverse">
                        {formatMessage(projectFilesMessages.beta)}
                      </Badge>
                    }
                  />
                </Box>
              }
            />
          </Box>
          <Button
            buttonStyle="primary"
            icon="stars"
            onClick={goToAnalysis}
            processing={isAddLoading || isUpdateLoading}
          >
            {formatMessage(messages.aiAnalysis)}
          </Button>
          {haveSubmissionsComeIn && (
            <Button
              buttonStyle="admin-dark-outlined"
              icon="delete"
              width="auto"
              onClick={openDeleteModal}
              data-cy="e2e-delete-survey-results"
            >
              {formatMessage(messages.deleteSurveyResults)}
            </Button>
          )}
        </Box>
        {exportStatusText && (
          <Text fontSize="s" color="textSecondary" m="0px">
            {exportStatusText}
          </Text>
        )}
        {showCaptureWarning && (
          <Text fontSize="s" color="orange500" m="0px">
            {formatMessage(wordMessages.exportCaptureWarning)}
          </Text>
        )}
      </Box>
      {modals}
    </>
  );
};

export default SurveyActions;
