import React from 'react';

import Text from 'design-system/Text';

import { IFlatCustomField } from 'api/custom_fields/types';
import useIdeaAnswerEdits from 'api/idea_answers/useIdeaAnswerEdits';
import { IIdeaData } from 'api/ideas/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import { changeText, questionOf } from './answerEdits';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';
import useAnswerLabels from './useAnswerLabels';

interface Props {
  response: IIdeaData;
  questions: IFlatCustomField[];
}

/** The changes managers made to a response's answers, newest first. */
const AnswerHistory = ({ response, questions }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const localize = useLocalize();
  const labels = useAnswerLabels();
  const isEdited = !!response.attributes.edited_by_manager_at;
  const { data: edits } = useIdeaAnswerEdits({
    ideaId: response.id,
    enabled: isEdited,
  });

  if (!isEdited || !edits || edits.data.length === 0) return null;

  const blank = formatMessage(messages.noAnswer);

  return (
    <section className={styles.history}>
      <Text as="h3" variant="bodyStrong" tone="primary">
        {formatMessage(messages.editHistory)}
      </Text>
      <ol className={styles.historyList}>
        {edits.data.map((edit) => {
          const { created_at, changes, reason, user_name } = edit.attributes;

          return (
            <li key={edit.id} className={styles.historyEntry}>
              <div className={styles.byline}>
                <Text as="span" variant="uiStrong" tone="primary">
                  {formatMessage(messages.editedBy, {
                    name: user_name ?? formatMessage(messages.deletedUser),
                    count: changes.length,
                  })}
                </Text>
                <Text as="span" variant="small" tone="secondary">
                  {formatDate(created_at, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </Text>
              </div>
              <ul className={styles.changeList}>
                {changes.map((change) => {
                  const question = questionOf(questions, change.key);
                  const text = changeText(question, change, labels);

                  return (
                    <li key={change.key} className={styles.change}>
                      <span className={styles.changeQuestion}>
                        {question
                          ? localize(question.title_multiloc)
                          : change.key}
                      </span>
                      <span className={styles.changeValues}>
                        {text.old ? <del>{text.old}</del> : blank}
                        {' → '}
                        <ins>{text.new ?? blank}</ins>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {reason && (
                <Text as="p" variant="small" tone="secondary">
                  {formatMessage(messages.changeReason, { reason })}
                </Text>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default AnswerHistory;
