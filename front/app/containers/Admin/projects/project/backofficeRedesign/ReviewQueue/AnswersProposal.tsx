import React, { useState } from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';
import {
  InputReviewAiResult,
  InputReviewDecision,
} from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import AnswerControl from '../SurveyResponseManager/AnswerControl';
import { isEditable, withAnswer } from '../SurveyResponseManager/answerEdits';

import ConfidenceDot from './ConfidenceDot';
import messages from './messages';
import ProposalCard from './ProposalCard';
import {
  addAnswers,
  confidenceOf,
  initialDraft,
  ProposalState,
} from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  questions: IFlatCustomField[];
  result: InputReviewAiResult;
  state: ProposalState;
  isSaving: boolean;
  onDecide: (decision: InputReviewDecision) => void;
  onEmphasise: (index: number | undefined) => void;
}

/**
 * The survey answers AI matched in a message, with how sure it was of each,
 * for the manager to correct and add as one response.
 */
const AnswersProposal = ({
  questions,
  result,
  state,
  isSaving,
  onDecide,
  onEmphasise,
}: Props) => {
  const { formatMessage } = useIntl();
  const [draft, setDraft] = useState(() => initialDraft(questions, result));

  return (
    <ProposalCard
      index={0}
      state={state}
      addLabel={formatMessage(messages.addResponse)}
      addition={addAnswers(questions, draft)}
      missingReason={formatMessage(messages.noAnswersYet)}
      isSaving={isSaving}
      onDecide={onDecide}
      onEmphasise={onEmphasise}
    >
      {state === 'open' &&
        questions.filter(isEditable).map((question) => (
          <div key={question.key} className={styles.answerRow}>
            <AnswerControl
              field={question}
              draft={draft}
              onChange={(key, value) =>
                setDraft((current) => withAnswer(current, key, value))
              }
            />
            <ConfidenceDot confidence={confidenceOf(result, question.key)} />
          </div>
        ))}
    </ProposalCard>
  );
};

export default AnswersProposal;
