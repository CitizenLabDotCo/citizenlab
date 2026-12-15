import React from 'react';

import AiLoader from 'design-system/AiLoader';
import Badge from 'design-system/Badge';
import Disclosure from 'design-system/Disclosure';
import InlineStatus from 'design-system/InlineStatus';
import ProgressBar from 'design-system/ProgressBar';

import { useIntl } from 'utils/cl-intl';

import { AutoTaggingTask, isActive } from './autoTaggingTask';
import messages from './messages';
import { RUN_NAMES } from './methods';

interface Props {
  // The latest auto-tagging of the phase's main analysis.
  task: AutoTaggingTask | undefined;
  // The auto tags of the phase.
  autoTagsCount: number;
  // Opens the Auto-tag modal.
  onOpen: () => void;
  // What Auto-tag does, on hover.
  tooltip?: string;
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  // The plan lacks auto-tagging.
  isLocked?: boolean;
}

/**
 * Auto-tag: the card opens the Auto-tag modal, and once auto tags exist it
 * counts them. It shows how a run is going, and a run that failed says so
 * under the header. The tags themselves are managed in their own card.
 */
const AutoTagCard = ({
  task,
  autoTagsCount,
  onOpen,
  tooltip,
  disabledReason,
  isLocked = false,
}: Props) => {
  const { formatMessage } = useIntl();
  const title = formatMessage(messages.autoTag);
  const method = task?.attributes.auto_tagging_method;

  // Nothing to launch while a run runs.
  if (task && isActive(task)) {
    return (
      <Disclosure header="static" title={title} actions={<AiLoader />}>
        <ProgressBar
          label={formatMessage(messages.progress2, {
            method:
              method && method !== 'custom'
                ? formatMessage(RUN_NAMES[method])
                : formatMessage(messages.autoTag),
          })}
          value={task.attributes.progress ?? 0}
        />
      </Disclosure>
    );
  }

  const canRun = !isLocked && !disabledReason;
  const hasFailed = task?.attributes.state === 'failed';
  const notice =
    canRun && hasFailed ? (
      <InlineStatus
        message={formatMessage(messages.runFailed)}
        action={{ label: formatMessage(messages.tryAgain), onPress: onOpen }}
      />
    ) : undefined;

  return (
    <Disclosure
      header="button"
      title={title}
      tooltip={tooltip}
      summary={
        autoTagsCount > 0 ? (
          // The check marks Auto-tag's done state: a run that succeeded.
          <Badge
            icon={
              task?.attributes.state === 'succeeded' ? 'check-14' : undefined
            }
          >
            {formatMessage(messages.autoTagsCount, { count: autoTagsCount })}
          </Badge>
        ) : undefined
      }
      // The star in the grey of the cards beside it: here it marks the
      // kind of action, it isn't the assistant acting.
      actionIcon={isLocked ? 'lock-16' : 'sparkle-16'}
      onPress={onOpen}
      disabledReason={disabledReason}
      notice={notice}
      wholeSummary
    />
  );
};

export default AutoTagCard;
