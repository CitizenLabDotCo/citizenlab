import React from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import { SpinnerGraphic } from 'design-system/Spinner';
import Text from 'design-system/Text';

import { IFlatCustomField } from 'api/custom_fields/types';
import {
  IInputReviewItemData,
  InputReviewDecision,
} from 'api/input_review_items/types';
import useDecideInputReviewItem from 'api/input_review_items/useDecideInputReviewItem';
import useRejectInputReviewItem from 'api/input_review_items/useRejectInputReviewItem';
import useRerunInputReviewItem from 'api/input_review_items/useRerunInputReviewItem';

import { useIntl } from 'utils/cl-intl';

import AnswersProposal from './AnswersProposal';
import ContributionProposal from './ContributionProposal';
import messages from './messages';
import { isReading, proposalState } from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  item: IInputReviewItemData;
  // The survey's questions; unused in an ideation phase.
  questions: IFlatCustomField[];
  isSurvey: boolean;
  onEmphasise: (index: number | undefined) => void;
  // After a decision, with the item as it now is.
  onDecided: (item: IInputReviewItemData) => void;
}

/**
 * What AI proposes from a message: the answers it matched, or the
 * contributions it found. Each is added as an input at once, or discarded.
 */
const ProposalsPane = ({
  item,
  questions,
  isSurvey,
  onEmphasise,
  onDecided,
}: Props) => {
  const { formatMessage } = useIntl();
  const decide = useDecideInputReviewItem();
  const reject = useRejectInputReviewItem();
  const rerun = useRerunInputReviewItem();
  const { status, ai_status, ai_result, matches_answers, channel } =
    item.attributes;

  if (status !== 'pending') {
    return (
      <div className={styles.proposals}>
        <Text variant="body" tone="tertiary">
          {formatMessage(
            status === 'approved'
              ? messages.summaryAdded
              : messages.summaryDiscarded
          )}
        </Text>
      </div>
    );
  }

  const savingIndex = decide.isPending
    ? decide.variables.decisions[0]?.index
    : undefined;
  const onDecide = (decision: InputReviewDecision) =>
    decide.mutate(
      { id: item.id, decisions: [decision] },
      { onSuccess: (response) => onDecided(response.data) }
    );
  const discardMessage = (
    <Button
      variant="quietSubtle"
      size={28}
      isPending={reject.isPending}
      onPress={() =>
        reject.mutate(item.id, {
          onSuccess: (response) => onDecided(response.data),
        })
      }
    >
      {formatMessage(messages.discardMessage)}
    </Button>
  );
  const contributions = ai_result.contributions ?? [];
  const failed = ai_status === 'failed';

  return (
    <div className={styles.proposals}>
      {isReading(item) && (
        <div className={styles.status}>
          <SpinnerGraphic />
          <Text variant="body" tone="secondary">
            {formatMessage(messages.reading)}
          </Text>
        </div>
      )}
      {failed && (
        <div className={styles.status}>
          <Text variant="body" tone="danger">
            {formatMessage(messages.readFailed)}
          </Text>
          <Button
            variant="quiet"
            size={28}
            icon="sparkle-16"
            isPending={rerun.isPending}
            onPress={() => rerun.mutate(item.id)}
          >
            {formatMessage(messages.readAgain)}
          </Button>
          {!matches_answers && discardMessage}
        </div>
      )}
      {decide.isError && (
        <Banner tone="error">{formatMessage(messages.decideFailed)}</Banner>
      )}
      {reject.isError && (
        <Banner tone="error">{formatMessage(messages.rejectFailed)}</Banner>
      )}

      {/* A manager can fill in the answers themselves when AI could not read
          the message, but contributions only come from AI. */}
      {matches_answers && !isReading(item) && (
        <>
          <span className={styles.proposalsHeading}>
            {formatMessage(messages.matchedToSurvey)}
          </span>
          <AnswersProposal
            questions={questions}
            result={ai_result}
            state={proposalState(item, 0)}
            isSaving={savingIndex === 0}
            onDecide={onDecide}
            onEmphasise={onEmphasise}
          />
          <span className={styles.footnote}>
            {formatMessage(messages.footnoteAnswers)}
          </span>
        </>
      )}

      {!matches_answers &&
        ai_status === 'succeeded' &&
        (contributions.length === 0 ? (
          <div className={styles.status}>
            <Text variant="body" tone="secondary">
              {formatMessage(messages.noContributions)}
            </Text>
            {discardMessage}
          </div>
        ) : (
          <>
            <span className={styles.proposalsHeading}>
              {formatMessage(
                isSurvey ? messages.foundResponses : messages.foundIdeas,
                { count: contributions.length, channel }
              )}
            </span>
            {contributions.map((contribution, index) => (
              <ContributionProposal
                key={index}
                index={index}
                contribution={contribution}
                state={proposalState(item, index)}
                isSurvey={isSurvey}
                isSaving={savingIndex === index}
                onDecide={onDecide}
                onEmphasise={onEmphasise}
              />
            ))}
            <span className={styles.footnote}>
              {formatMessage(
                isSurvey ? messages.footnoteResponses2 : messages.footnoteIdeas2
              )}
            </span>
          </>
        ))}
    </div>
  );
};

export default ProposalsPane;
