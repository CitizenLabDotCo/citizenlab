import React, { useState } from 'react';

import IconButton from 'design-system/IconButton';
import DesignSystemSidePanel from 'design-system/SidePanel';
import Spinner from 'design-system/Spinner';

import { IFlatCustomField } from 'api/custom_fields/types';
import useIdeaById from 'api/ideas/useIdeaById';

import { useIntl } from 'utils/cl-intl';

import LikelySpamBanner from '../InputManager/SidePanel/LikelySpamBanner';
import PanelHeader, {
  PanelNavigation,
} from '../InputManager/SidePanel/PanelHeader';
import TagsProperty from '../InputManager/SidePanel/TagsProperty';

import AnswerHistory from './AnswerHistory';
import messages from './messages';
import ResponseAnswerForm from './ResponseAnswerForm';
import ResponseAnswers from './ResponseAnswers';
import RestoreBanner from './RestoreBanner';
import styles from './SurveyResponseManager.module.css';
import 'design-system/tokens.css';

interface Props {
  responseId: string | undefined;
  questions: IFlatCustomField[];
  context: string;
  navigation: PanelNavigation | undefined;
  onClose: () => void;
  onDelete: (responseId: string) => void;
  onRestore: (responseId: string) => void;
}

const ResponsePanel = ({
  responseId,
  questions,
  context,
  navigation,
  onClose,
  onDelete,
  onRestore,
}: Props) => {
  const { formatMessage } = useIntl();
  // Kept by id, so moving to another response leaves the edit.
  const [editingId, setEditingId] = useState<string>();
  const { data: response, isPlaceholderData } = useIdeaById(responseId);
  const isLoaded = !!response && !isPlaceholderData;
  const restorableUntil = response?.data.attributes.restorable_until;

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
            {restorableUntil ? (
              <RestoreBanner
                restorableUntil={restorableUntil}
                onRestore={() => onRestore(response.data.id)}
              />
            ) : (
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
                  aria-label={formatMessage(messages.moveToDeleted, {
                    count: 1,
                  })}
                  onPress={() => onDelete(response.data.id)}
                />
              </div>
            )}
            {/* A response in the bin can only be read or restored. */}
            {!restorableUntil && (
              <>
                <LikelySpamBanner idea={response.data} />
                <div className={styles.tagRows}>
                  <TagsProperty idea={response.data} source="people" />
                  <TagsProperty idea={response.data} source="ai" />
                </div>
              </>
            )}
            <ResponseAnswers response={response.data} questions={questions} />
            {!restorableUntil && (
              <AnswerHistory response={response.data} questions={questions} />
            )}
          </div>
        )}
      </div>
    </DesignSystemSidePanel>
  );
};

export default ResponsePanel;
