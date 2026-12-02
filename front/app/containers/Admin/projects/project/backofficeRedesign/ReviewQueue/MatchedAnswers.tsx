import React from 'react';

import Text from 'design-system/Text';

import { IFlatCustomField } from 'api/custom_fields/types';
import { InputReviewAiResult } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import AnswerControl from '../SurveyResponseManager/AnswerControl';
import { AnswerDraft, isEditable } from '../SurveyResponseManager/answerEdits';

import ConfidenceDot from './ConfidenceDot';
import messages from './messages';
import { confidenceOf } from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  questions: IFlatCustomField[];
  result: InputReviewAiResult;
  draft: AnswerDraft;
  onChange: (key: string, value: unknown) => void;
}

/** The survey answers AI matched, for the manager to check and correct. */
const MatchedAnswers = ({ questions, result, draft, onChange }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <>
      <Text variant="uiStrong" tone="primary">
        {formatMessage(messages.matchedToSurvey)}
      </Text>
      {questions.filter(isEditable).map((question) => (
        <div key={question.key} className={styles.answerRow}>
          <AnswerControl field={question} draft={draft} onChange={onChange} />
          <ConfidenceDot confidence={confidenceOf(result, question.key)} />
        </div>
      ))}
    </>
  );
};

export default MatchedAnswers;
