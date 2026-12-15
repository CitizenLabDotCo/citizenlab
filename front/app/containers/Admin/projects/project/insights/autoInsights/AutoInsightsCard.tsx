import React, { useState } from 'react';

import Button from 'design-system/Button';
import DashboardCard from 'design-system/DashboardCard';
import EmptyState from 'design-system/EmptyState';
import FindingTile from 'design-system/FindingTile';
import InlineStatus from 'design-system/InlineStatus';
import Skeleton from 'design-system/Skeleton';
import Text from 'design-system/Text';

import usePhaseAutoInsights from 'api/phase_auto_insights/usePhaseAutoInsights';
import { IPhaseData } from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import askAiMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './AutoInsights.module.css';
import { cellKey } from './findings';
import messages from './messages';
import useCompareParams from './useCompareParams';
import useFindingText from './useFindingText';
import useSummarizeInChat from './useSummarizeInChat';

// The first findings; the others show on request.
const FIRST_FINDINGS = 6;

interface Props {
  phase: IPhaseData;
  // Shows a chat beside the dashboard; none without questions in the plan.
  openChat: ((chatId: string) => void) | undefined;
}

/**
 * The groups of people that post or like an auto tag clearly more or less
 * than average. Counted, not written by AI.
 */
const AutoInsightsCard = ({ phase, openChat }: Props) => {
  const { formatMessage } = useIntl();
  const hasAnalysis = useFeatureFlag({ name: 'analysis' });
  const hasAutoInsights = useFeatureFlag({ name: 'auto_insights' });
  const isInPlan = hasAnalysis && hasAutoInsights;
  const { data } = usePhaseAutoInsights(phase.id, { enabled: isInPlan });
  const { open } = useCompareParams();
  const { sentence, basis } = useFindingText();
  const chat = useSummarizeInChat(phase, openChat);
  const [showsAll, setShowsAll] = useState(false);

  const title = formatMessage(messages.autoInsights);

  if (!isInPlan) {
    return (
      <DashboardCard title={title}>
        <div className={styles.centred}>
          <Button
            icon="lock-16"
            disabledReason={formatMessage(messages.notInPlan)}
          >
            {formatMessage(messages.viewAutoInsights)}
          </Button>
        </div>
      </DashboardCard>
    );
  }

  if (!data) return <Skeleton shape="block" height={144} />;

  const { enough_participants, findings } = data.data.attributes;

  if (!enough_participants) {
    return (
      <DashboardCard title={title}>
        <EmptyState context="card">
          {formatMessage(messages.fewParticipants)}
        </EmptyState>
      </DashboardCard>
    );
  }

  if (findings.length === 0) {
    return (
      <DashboardCard title={title}>
        <div className={styles.centred}>
          <Button icon="eye-16" onPress={() => open({ unit: 'inputs' })}>
            {formatMessage(messages.viewAllInsights)}
          </Button>
        </div>
      </DashboardCard>
    );
  }

  const shown = showsAll ? findings : findings.slice(0, FIRST_FINDINGS);

  return (
    <DashboardCard
      title={title}
      actions={
        <Text variant="ui" tone="tertiary">
          {formatMessage(messages.findingsCount, { count: findings.length })}
        </Text>
      }
    >
      <ul className={styles.findings}>
        {shown.map((finding) => {
          const key = `${finding.unit}:${cellKey(
            finding.tag.id,
            finding.bin.id
          )}`;
          const text = sentence({
            unit: finding.unit,
            count: finding.count,
            lift: finding.lift,
            tag: finding.tag.name,
            answer: finding.bin.answer_multiloc,
            question: finding.custom_field.title_multiloc,
          });

          return (
            <li key={key} className={styles.finding}>
              <FindingTile
                basis={basis(finding)}
                onPress={() =>
                  open({
                    unit: finding.unit,
                    customFieldId: finding.custom_field.id,
                    cell: cellKey(finding.tag.id, finding.bin.id),
                  })
                }
                summarizeLabel={formatMessage(messages.summarizeInChat)}
                onSummarize={() =>
                  chat.summarize?.({
                    key,
                    finding: text,
                    ideaIds: finding.idea_ids,
                  })
                }
                isSummarizing={chat.pendingKey === key}
                summarizeDisabledReason={chat.disabledReason}
              >
                {text}
              </FindingTile>
            </li>
          );
        })}
      </ul>
      {chat.retry && (
        <InlineStatus
          message={formatMessage(askAiMessages.answerFailed)}
          action={{
            label: formatMessage(askAiMessages.tryAgain),
            onPress: chat.retry,
          }}
        />
      )}
      {!showsAll && findings.length > FIRST_FINDINGS && (
        <div className={styles.seeAll}>
          <Button onPress={() => setShowsAll(true)}>
            {formatMessage(messages.seeAll, { count: findings.length })}
          </Button>
        </div>
      )}
    </DashboardCard>
  );
};

export default AutoInsightsCard;
