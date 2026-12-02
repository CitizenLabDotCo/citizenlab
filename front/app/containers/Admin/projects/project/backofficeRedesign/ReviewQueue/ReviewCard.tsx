import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import { SpinnerGraphic } from 'design-system/Spinner';
import Text from 'design-system/Text';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IInputReviewItemData } from 'api/input_review_items/types';
import useApproveInputReviewItem from 'api/input_review_items/useApproveInputReviewItem';
import useRerunInputReviewItem from 'api/input_review_items/useRerunInputReviewItem';

import { useIntl } from 'utils/cl-intl';

import { withAnswer } from '../SurveyResponseManager/answerEdits';

import MatchedAnswers from './MatchedAnswers';
import messages from './messages';
import ProposedContributions from './ProposedContributions';
import RejectBox from './RejectBox';
import {
  approvalFor,
  initialDraft,
  initialSelection,
  toggled,
  unsureCount,
} from './review';
import styles from './ReviewQueue.module.css';
import SourcePane from './SourcePane';

interface Props {
  item: IInputReviewItemData;
  // The survey's questions; unused in an ideation phase.
  questions: IFlatCustomField[];
  isSurvey: boolean;
}

/**
 * One message waiting for review: the message on the left, what AI found in
 * it on the right, for the manager to correct and approve or reject.
 */
const ReviewCard = ({ item, questions, isSurvey }: Props) => {
  const { formatMessage } = useIntl();
  const { ai_status, ai_result, matches_answers } = item.attributes;
  const [draft, setDraft] = useState(() => initialDraft(questions, ai_result));
  const [selection, setSelection] = useState(() => initialSelection(ai_result));
  const [rejecting, setRejecting] = useState(false);
  const approve = useApproveInputReviewItem();
  const rerun = useRerunInputReviewItem();

  const isReading = ai_status === 'pending' || ai_status === 'in_progress';
  const failed = ai_status === 'failed';
  // A manager can fill in the answers themselves when AI could not read the
  // message, but contributions only come from AI.
  const showsAnswers = matches_answers && !isReading;
  const showsContributions = !matches_answers && ai_status === 'succeeded';
  const approval = approvalFor(item, questions, draft, selection);
  const unsure = unsureCount(questions, ai_result);

  const footerNote = matches_answers
    ? unsure > 0
      ? formatMessage(messages.answersToCheck, { count: unsure })
      : ai_status === 'succeeded'
      ? formatMessage(messages.allConfident)
      : undefined
    : formatMessage(
        isSurvey
          ? messages.contributionsBecomeResponses
          : messages.contributionsBecomeIdeas
      );

  return (
    <article className={styles.card}>
      <SourcePane item={item} />
      <div className={styles.match}>
        {isReading && (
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
              icon="sparkles-16"
              isPending={rerun.isPending}
              onPress={() => rerun.mutate(item.id)}
            >
              {formatMessage(messages.readAgain)}
            </Button>
          </div>
        )}
        {showsAnswers && (
          <MatchedAnswers
            questions={questions}
            result={ai_result}
            draft={draft}
            onChange={(key, value) =>
              setDraft((current) => withAnswer(current, key, value))
            }
          />
        )}
        {showsContributions && (
          <ProposedContributions
            contributions={ai_result.contributions ?? []}
            selection={selection}
            onToggle={(index) =>
              setSelection((current) => toggled(current, index))
            }
          />
        )}
        {approve.isError && (
          <Banner tone="error">{formatMessage(messages.approveFailed)}</Banner>
        )}
        {rejecting ? (
          <RejectBox itemId={item.id} onCancel={() => setRejecting(false)} />
        ) : (
          <div className={styles.footer}>
            {!isReading && footerNote && (
              <span className={styles.footerNote}>{footerNote}</span>
            )}
            <Button
              variant="quietDanger"
              size={28}
              onPress={() => setRejecting(true)}
            >
              {formatMessage(messages.reject)}
            </Button>
            <Button
              variant="primary"
              size={28}
              isPending={approve.isPending}
              isDisabled={isReading}
              disabledReason={
                !isReading && !approval
                  ? formatMessage(
                      matches_answers
                        ? messages.noAnswersYet
                        : messages.noContributionsChosen
                    )
                  : undefined
              }
              onPress={() => {
                if (approval) approve.mutate(approval);
              }}
            >
              {formatMessage(
                matches_answers ? messages.approve : messages.addSelected
              )}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
};

export default ReviewCard;
