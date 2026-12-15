import React, { useState } from 'react';

import IconButton from 'design-system/IconButton';
import DesignSystemSidePanel from 'design-system/SidePanel';
import Spinner from 'design-system/Spinner';

import { IFlatCustomField } from 'api/custom_fields/types';
import useIdeaById from 'api/ideas/useIdeaById';

import { useIntl } from 'utils/cl-intl';

import inputManagerMessages from '../InputManager/messages';
import AutoTagsProperty from '../InputManager/SidePanel/AutoTagsProperty';
import FlagProperty from '../InputManager/SidePanel/FlagProperty';
import PanelHeader, {
  PanelNavigation,
} from '../InputManager/SidePanel/PanelHeader';

import AnswerHistory from './AnswerHistory';
import DeleteResponsesDialog from './DeleteResponsesDialog';
import messages from './messages';
import ResponseAnswerForm from './ResponseAnswerForm';
import ResponseAnswers from './ResponseAnswers';
import styles from './SurveyResponseManager.module.css';
import 'design-system/tokens.css';

interface Props {
  responseId: string | undefined;
  // The survey phase, whose main analysis holds the auto tags.
  phaseId: string;
  questions: IFlatCustomField[];
  context: string;
  navigation: PanelNavigation | undefined;
  onClose: () => void;
  onDelete: (responseId: string) => void;
  isDeleting: boolean;
}

const ResponsePanel = ({
  responseId,
  phaseId,
  questions,
  context,
  navigation,
  onClose,
  onDelete,
  isDeleting,
}: Props) => {
  const { formatMessage } = useIntl();
  const deleteDisabledReason = isDeleting
    ? formatMessage(messages.waitForDelete)
    : undefined;
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  // Kept by id, so moving to another response leaves the edit.
  const [editingId, setEditingId] = useState<string>();
  const { data: response, isPlaceholderData } = useIdeaById(responseId);
  const isLoaded = !!response && !isPlaceholderData;

  return (
    <DesignSystemSidePanel
      variant="floating"
      isOpen={!!responseId}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={context}
      headActions={
        navigation && (
          <PanelHeader navigation={navigation} inputTerm="response" />
        )
      }
    >
      <div id="e2e-side-modal-content">
        {!isLoaded && !!responseId && (
          <div className={styles.loading}>
            <Spinner />
          </div>
        )}
        {response && isLoaded && editingId === response.data.id && (
          <ResponseAnswerForm
            response={response.data}
            questions={questions}
            onDone={() => setEditingId(undefined)}
          />
        )}
        {response && isLoaded && editingId !== response.data.id && (
          <div className={styles.response}>
            <div className={styles.panelActions}>
              <IconButton
                variant="bordered"
                icon="square-pen-16"
                aria-label={formatMessage(messages.editAnswers)}
                onPress={() => setEditingId(response.data.id)}
              />
              <IconButton
                variant="bordered"
                icon="trash-2-16"
                aria-label={formatMessage(inputManagerMessages.delete)}
                disabledReason={deleteDisabledReason}
                onPress={() => setDeleteDialogOpen(true)}
              />
            </div>
            <div className={styles.tagRows}>
              <FlagProperty
                idea={response.data}
                onDeleteDuplicate={() => setDeleteDialogOpen(true)}
                deleteDuplicateDisabledReason={deleteDisabledReason}
              />
              <AutoTagsProperty ideaId={response.data.id} phaseId={phaseId} />
            </div>
            <ResponseAnswers response={response.data} questions={questions} />
            <AnswerHistory response={response.data} questions={questions} />
          </div>
        )}
      </div>
      {responseId && (
        <DeleteResponsesDialog
          count={1}
          isOpen={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          isPending={isDeleting}
          onConfirm={() => onDelete(responseId)}
        />
      )}
    </DesignSystemSidePanel>
  );
};

export default ResponsePanel;
