import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import { ListBoxOption } from 'design-system/ListBox';
import Modal from 'design-system/Modal';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';
import { ManualChannel, manualChannels } from 'api/manual_responses/types';
import useAddManualResponse from 'api/manual_responses/useAddManualResponse';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_LABELS } from '../InputManager/channels';
import inputManagerMessages from '../InputManager/messages';

import AnswerControl from './AnswerControl';
import {
  AnswerDraft,
  isEditable,
  newResponseAnswers,
  withAnswer,
} from './answerEdits';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';

interface Props {
  phaseId: string;
  questions: IFlatCustomField[];
  onClose: () => void;
  onAdded: (responseId: string) => void;
}

const isManualChannel = (value: unknown): value is ManualChannel =>
  manualChannels.some((channel) => channel === value);

/** A manager typing in a survey response received offline. */
const AddResponseModal = ({ phaseId, questions, onClose, onAdded }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const [channel, setChannel] = useState<ManualChannel>('paper');
  const [draft, setDraft] = useState<AnswerDraft>({});
  const { mutate: addResponse, isPending, isError } = useAddManualResponse();

  const editableQuestions = questions.filter(isEditable);
  const otherQuestions = questions.filter((question) => !isEditable(question));

  const save = () => {
    addResponse(
      { phaseId, channel, answers: newResponseAnswers(questions, draft) },
      { onSuccess: (idea) => onAdded(idea.data.id) }
    );
  };

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen && !isPending) onClose();
      }}
      title={formatMessage(messages.addResponse)}
      description={formatMessage(messages.addResponseDescription)}
      size={866}
      primaryAction={{
        label: formatMessage(messages.saveResponse),
        onPress: save,
        isPending,
      }}
      secondaryAction={{ label: formatMessage(messages.cancelEdit) }}
      isCloseDisabled={isPending}
    >
      <div className={styles.answerForm}>
        {isError && (
          <Banner tone="error">
            {formatMessage(messages.addResponseError)}
          </Banner>
        )}
        <Select
          label={formatMessage(inputManagerMessages.channelColumn)}
          value={channel}
          onChange={(value) => {
            if (isManualChannel(value)) setChannel(value);
          }}
        >
          {manualChannels.map((option) => (
            <ListBoxOption key={option} id={option}>
              {formatMessage(CHANNEL_LABELS[option])}
            </ListBoxOption>
          ))}
        </Select>
        <div className={styles.answers}>
          {editableQuestions.map((question) => (
            <AnswerControl
              key={question.key}
              field={question}
              draft={draft}
              onChange={(key, value) =>
                setDraft((current) => withAnswer(current, key, value))
              }
            />
          ))}
        </div>
        {otherQuestions.length > 0 && (
          <div className={styles.answerItem}>
            <span className={styles.fieldNote}>
              {formatMessage(messages.notTypeable)}
            </span>
            <ul className={styles.otherQuestions}>
              {otherQuestions.map((question) => (
                <li key={question.key}>{localize(question.title_multiloc)}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default AddResponseModal;
