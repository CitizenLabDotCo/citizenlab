import React from 'react';

import Text from 'design-system/Text';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdea } from 'api/ideas/types';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import { answerText, fileAnswer, followUpText } from './answers';
import FilePreview from './FilePreview';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';
import TypedInBy from './TypedInBy';
import useAnswerLabels from './useAnswerLabels';
import useRespondentName from './useRespondentName';

interface Props {
  response: IIdea;
  questions: IFlatCustomField[];
}

const ResponseAnswers = ({ response, questions }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locale = useLocale();
  const labels = useAnswerLabels();
  const respondent = useRespondentName(response.data);
  const { published_at } = response.data.attributes;

  return (
    <div className={styles.response}>
      <div className={styles.byline}>
        <Text as="span" variant="uiStrong" tone="primary">
          {respondent}
        </Text>
        {published_at && (
          <Text as="span" variant="small" tone="secondary">
            {timeAgo(Date.parse(published_at), locale)}
          </Text>
        )}
      </div>
      <TypedInBy response={response} />
      <dl className={styles.answers}>
        {questions.map((question) => {
          const answer = answerText(question, response.data, labels);
          const followUp = followUpText(question, response.data);
          const file = fileAnswer(question, response.data);

          return (
            <div key={question.key} className={styles.answerItem}>
              <dt className={styles.question}>
                {localize(question.title_multiloc)}
              </dt>
              {file ? (
                <dd className={styles.answerText}>
                  <FilePreview responseId={response.data.id} file={file} />
                </dd>
              ) : (
                <dd className={answer ? styles.answerText : styles.noAnswer}>
                  {answer ?? formatMessage(messages.noAnswer)}
                </dd>
              )}
              {followUp && <dd className={styles.answerText}>{followUp}</dd>}
            </div>
          );
        })}
      </dl>
    </div>
  );
};

export default ResponseAnswers;
