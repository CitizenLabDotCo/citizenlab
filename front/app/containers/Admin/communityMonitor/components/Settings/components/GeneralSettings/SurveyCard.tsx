import React, { useState } from 'react';

import { useRouter } from '@tanstack/react-router';

import Button from 'design-system/Button';
import IconButton from 'design-system/IconButton';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';
import Spinner from 'design-system/Spinner';
import Switch from 'design-system/Switch';

import { IPhaseData } from 'api/phases/types';
import useUpdatePhase from 'api/phases/useUpdatePhase';
import { IProjectData } from 'api/projects/types';
import useFormSubmissionCount from 'api/submission_count/useSubmissionCount';
import useDeleteSurveyResults from 'api/survey_results/useDeleteSurveyResults';
import { downloadSurveyResults } from 'api/survey_results/utils';

import useLocale from 'hooks/useLocale';

import useInputResponseExport from 'containers/Admin/projects/project/inputResponseExport/useInputResponseExport';

import DeleteModal from 'components/admin/SurveyDeleteModal/SurveyDeleteModal';
import EditWarningModal from 'components/admin/SurveyEditWarningModal';
import moreActionsMessages from 'components/UI/MoreActionsMenu/messages';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { getFormActionsConfig } from 'utils/configs/formActionsConfig/utils';

import viewSurveyMessages from '../../../ViewSurveyButton/messages';
import messages from '../../messages';

import styles from './SurveyCard.module.css';
import 'design-system/tokens.css';

interface Props {
  project: IProjectData;
  phase: IPhaseData;
}

const SurveyCard = ({ project, phase }: Props) => {
  const locale = useLocale();
  const router = useRouter();
  const { formatMessage } = useIntl();
  const phaseId = phase.id;

  const { mutate: updatePhase } = useUpdatePhase();

  // The shared responses export flow (PDF/Excel with PII review).
  const inputResponseExport = useInputResponseExport({
    projectId: project.id,
    phaseId,
  });

  // Form hooks
  const { mutate: deleteFormResults } = useDeleteSurveyResults();
  const { data: submissionCount } = useFormSubmissionCount({
    phaseId,
  });

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditWarningModal, setShowEditWarningModal] = useState(false);

  // Other states
  const [isDownloading, setIsDownloading] = useState(false);

  if (!submissionCount) {
    return null;
  }

  // Form-related variables
  const haveSubmissionsComeIn =
    submissionCount.data.attributes.totalSubmissions > 0;

  // Variables from form config
  const { postingEnabled, togglePostingEnabled } = getFormActionsConfig(
    project,
    updatePhase,
    phase
  );
  const editFormLink = `/admin/community-monitor/projects/${project.id}/phases/${phaseId}/survey/edit`;
  const importerPath = router.buildLocation({
    to: '/$locale/admin/projects/$projectId/phases/$phaseId/input-importer',
    params: { locale, projectId: project.id, phaseId },
  }).href;
  const surveyPath = router.buildLocation({
    to: '/$locale/projects/$slug/surveys/new/$phaseId',
    params: { locale, slug: project.attributes.slug, phaseId },
  }).href;

  // Functions to handle modal states
  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  // Functions to handle results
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

  const handleDownloadResults = async () => {
    try {
      setIsDownloading(true);
      await downloadSurveyResults(locale, phase);
    } catch (error) {
      // Not handling errors for now
    } finally {
      setIsDownloading(false);
    }
  };

  if (isDownloading) {
    return <Spinner />;
  }

  return (
    <>
      <div className={styles.row}>
        <span className="intercom-community-monitor-open-for-responses-toggle">
          <Switch
            size={26}
            isSelected={postingEnabled}
            onChange={togglePostingEnabled}
          >
            {formatMessage(messages.openForResponses)}
          </Switch>
        </span>
        <div className={styles.actions}>
          <Button icon="file-16" href={importerPath}>
            {formatMessage(messages.importInputs)}
          </Button>
          <Button icon="eye-16" href={surveyPath} target="_blank">
            {formatMessage(viewSurveyMessages.viewSurveyText)}
          </Button>
          <span className="intercom-community-monitor-edit-survey-content">
            <Button
              variant="primary"
              icon="pencil-14"
              onPress={() => {
                haveSubmissionsComeIn
                  ? setShowEditWarningModal(true)
                  : clHistory.push(editFormLink);
              }}
            >
              {formatMessage(messages.editSurvey)}
            </Button>
          </span>
          <MenuTrigger>
            <IconButton
              icon="more-horizontal-16"
              aria-label={formatMessage(moreActionsMessages.moreOptions)}
              data-cy="e2e-more-survey-actions-button"
            />
            <Menu
              aria-label={formatMessage(moreActionsMessages.moreOptions)}
              placement="bottom end"
            >
              <MenuItem
                id="export-pdf"
                icon="download-16"
                onAction={inputResponseExport.openPdfExportModal}
              >
                {formatMessage(messages.exportResponsesToPdf)}
              </MenuItem>
              <MenuItem
                id="export-xlsx"
                icon="download-16"
                onAction={inputResponseExport.openXlsxExportModal}
                data-cy="e2e-export-responses-xlsx"
              >
                {formatMessage(messages.exportResponsesToXlsx)}
              </MenuItem>
              {haveSubmissionsComeIn && (
                <MenuItem
                  id="delete-results"
                  variant="danger"
                  icon="trash-2-16"
                  onAction={() => setShowDeleteModal(true)}
                >
                  {formatMessage(messages.deleteSurveyResults)}
                </MenuItem>
              )}
            </Menu>
          </MenuTrigger>
        </div>
      </div>
      <EditWarningModal
        editFormLink={editFormLink}
        showEditWarningModal={showEditWarningModal}
        setShowEditWarningModal={setShowEditWarningModal}
        handleDownloadResults={handleDownloadResults}
      />
      <DeleteModal
        showDeleteModal={showDeleteModal}
        closeDeleteModal={closeDeleteModal}
        deleteResults={deleteResults}
      />
      {inputResponseExport.modal}
    </>
  );
};

export default SurveyCard;
