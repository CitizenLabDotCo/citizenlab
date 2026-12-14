import React, { ReactNode } from 'react';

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
  // The tags listed in the card.
  tagsCount: number;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  // Opens the Auto-tag modal.
  onOpen: () => void;
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  // The plan lacks auto-tagging.
  isLocked?: boolean;
  // The tag list, shown while the card is open.
  children: ReactNode;
}

/**
 * The tags: the card opens their list, on every plan. Auto-tag starts from
 * the list. The card shows how a run is going, and a run that failed says so
 * under the header.
 */
const AutoTagCard = ({
  task,
  tagsCount,
  isExpanded,
  onExpandedChange,
  onOpen,
  disabledReason,
  isLocked = false,
  children,
}: Props) => {
  const { formatMessage } = useIntl();
  const title = formatMessage(messages.tagsCardTitle);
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
  const notice =
    canRun && task?.attributes.state === 'failed' ? (
      <InlineStatus
        message={formatMessage(messages.runFailed)}
        action={{ label: formatMessage(messages.tryAgain), onPress: onOpen }}
      />
    ) : undefined;

  // No tags yet: the card is the way to Auto-tag.
  if (tagsCount === 0) {
    return (
      <Disclosure
        header="button"
        title={title}
        actionIcon={isLocked ? 'lock-16' : 'sparkle-16'}
        actionTone={isLocked ? undefined : 'ai'}
        onPress={onOpen}
        disabledReason={disabledReason}
        notice={notice}
      />
    );
  }

  return (
    <Disclosure
      title={title}
      summary={
        <Badge
          icon={task?.attributes.state === 'succeeded' ? 'check-14' : undefined}
        >
          {formatMessage(messages.tagsCount, { count: tagsCount })}
        </Badge>
      }
      keepSummary
      notice={notice}
      isExpanded={isExpanded}
      onExpandedChange={onExpandedChange}
    >
      {children}
    </Disclosure>
  );
};

export default AutoTagCard;
