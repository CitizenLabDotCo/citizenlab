import React from 'react';

import Button from 'design-system/Button';
import Icon from 'design-system/Icon';
import IconButton from 'design-system/IconButton';
import { SpinnerGraphic } from 'design-system/Spinner';

import { isSummarizing } from 'api/phase_comments_summaries/types';
import usePhaseCommentsSummary from 'api/phase_comments_summaries/usePhaseCommentsSummary';
import useSummarizePhaseComments from 'api/phase_comments_summaries/useSummarizePhaseComments';

import { useIntl } from 'utils/cl-intl';

import useAnswerTime from '../AskAi/useAnswerTime';
import messages from '../messages';

import styles from './SidePanel.module.css';

interface Props {
  phaseId: string;
  ideaId: string;
  commentsCount: number;
}

// Under the comment tabs: AI summarizes the input's comments, then shows the
// summary in a card with what it read and when.
const CommentsSummary = ({ phaseId, ideaId, commentsCount }: Props) => {
  const { formatMessage } = useIntl();
  const params = { phaseId, inputId: ideaId };
  const { data: summary } = usePhaseCommentsSummary(params);
  const summarize = useSummarizePhaseComments();
  const isWriting = summarize.isPending || isSummarizing(summary);
  const attributes = summary?.data.attributes;
  const { time } = useAnswerTime(
    attributes?.generated_at ??
      attributes?.created_at ??
      new Date().toISOString()
  );

  if (commentsCount === 0) return null;

  const start = () => summarize.mutate(params);

  if (!summary && !summarize.isPending) {
    return (
      <div className={styles.commentsSummary}>
        <Button variant="secondary" size={28} icon="sparkle-16" onPress={start}>
          {formatMessage(messages.summarizeComments)}
        </Button>
      </div>
    );
  }

  const failed = !isWriting && !attributes?.summary;

  return (
    <section
      className={`${styles.commentsSummary} ${styles.summaryCard}`}
      aria-label={formatMessage(messages.aiSummary)}
    >
      <div className={styles.summaryHead}>
        <Icon name="sparkle-16" className={styles.summaryStar} />
        <span className={styles.summaryTitle}>
          {formatMessage(messages.aiSummary)}
        </span>
        {!isWriting && (
          <IconButton
            icon="rotate-ccw-16"
            aria-label={formatMessage(messages.refreshSummary)}
            onPress={start}
          />
        )}
      </div>
      {isWriting ? (
        <div className={styles.summaryLoading} role="status">
          <SpinnerGraphic />
          {formatMessage(messages.summarizingComments, {
            count: commentsCount,
          })}
        </div>
      ) : failed ? (
        <p className={styles.summaryText}>
          {formatMessage(messages.summaryFailed)}
        </p>
      ) : (
        <>
          <p className={styles.summaryText}>{attributes?.summary}</p>
          <div className={styles.summaryMeta}>
            <span>
              {formatMessage(messages.commentsRead, {
                count: attributes?.comments_count ?? 0,
              })}
            </span>
            <span>{time}</span>
          </div>
        </>
      )}
    </section>
  );
};

export default CommentsSummary;
