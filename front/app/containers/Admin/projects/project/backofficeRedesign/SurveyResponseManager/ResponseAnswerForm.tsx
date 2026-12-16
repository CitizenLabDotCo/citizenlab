import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import TextArea from 'design-system/TextArea';

import { IFlatCustomField } from 'api/custom_fields/types';
import useUpdateIdeaAnswers from 'api/idea_answers/useUpdateIdeaAnswers';
import { IIdeaData } from 'api/ideas/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import AnswerControl from './AnswerControl';
import {
  AnswerDraft,
  changedAnswers,
  draftOf,
  isEditable,
  withAnswer,
} from './answerEdits';
import { answerText, fileAnswer } from './answers';
import FilePreview from './FilePreview';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';
import useAnswerLabels from './useAnswerLabels';

interface Props {
  response: IIdeaData;
  questions: IFlatCustomField[];
  onDone: () => void;
}

/** A manager changing the answers of a submitted survey response. */
const ResponseAnswerForm = ({ response, questions, onDone }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const labels = useAnswerLabels();
  const [draft, setDraft] = useState<AnswerDraft>(() =>
    draftOf(questions, response)
  );
  const [reason, setReason] = useState('');
  const { mutate: updateAnswers, isPending, isError } = useUpdateIdeaAnswers();

  const answers = changedAnswers(questions, response, draft);
  const hasChanges = Object.keys(answers).length > 0;

  const save = () => {
    updateAnswers(
      { ideaId: response.id, answers, reason: reason.trim() || undefined },
      { onSuccess: onDone }
    );
  };

  return (
    <form
      className={styles.answerForm}
      onSubmit={(event) => {
        event.preventDefault();
        if (hasChanges) save();
      }}
    >
      {isError && (
        <Banner tone="error">{formatMessage(messages.saveAnswersError)}</Banner>
      )}
      <div className={styles.answers}>
        {questions.map((question) => {
          const file = fileAnswer(question, response);

          return isEditable(question) ? (
            <AnswerControl
              key={question.key}
              field={question}
              draft={draft}
              onChange={(key, value) =>
                setDraft((current) => withAnswer(current, key, value))
              }
            />
          ) : (
            <div key={question.key} className={styles.answerItem}>
              <span className={styles.question}>
                {localize(question.title_multiloc)}
              </span>
              <span className={styles.answerText}>
                {file ? (
                  <FilePreview responseId={response.id} file={file} />
                ) : (
                  answerText(question, response, labels) ??
                  formatMessage(messages.noAnswer)
                )}
              </span>
              <span className={styles.notEditable}>
                {formatMessage(messages.notEditable)}
              </span>
            </div>
          );
        })}
      </div>
      <div className={styles.answerControl}>
        <TextArea
          label={formatMessage(messages.reasonForChange)}
          value={reason}
          onChange={setReason}
        />
        <span className={styles.fieldNote}>
          {formatMessage(messages.reasonForChangeDescription)}
        </span>
      </div>
      <div className={styles.formActions}>
        <Button variant="secondary" onPress={onDone}>
          {formatMessage(messages.cancelEdit)}
        </Button>
        <Button
          variant="primary"
          type="submit"
          isPending={isPending}
          disabledReason={
            hasChanges ? undefined : formatMessage(messages.noAnswerChanges)
          }
        >
          {formatMessage(messages.saveAnswers)}
        </Button>
      </div>
    </form>
  );
};

export default ResponseAnswerForm;
