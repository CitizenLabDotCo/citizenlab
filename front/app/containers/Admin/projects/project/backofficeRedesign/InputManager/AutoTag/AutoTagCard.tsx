import React, { ReactNode } from 'react';

import AiLoader from 'design-system/AiLoader';
import Badge from 'design-system/Badge';
import Disclosure from 'design-system/Disclosure';
import InlineStatus from 'design-system/InlineStatus';
import ProgressBar from 'design-system/ProgressBar';

import { IAutoTagRunData, isRunning } from 'api/auto_tag_runs/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { METHOD_COPY } from './methods';

interface Props {
  run: IAutoTagRunData | null | undefined;
  countLabel: (count: number) => string;
  inputTerm: string;
  // The project's tags.
  tagsCount: number;
  // Inputs of the phase without a tag.
  untaggedCount: number | undefined;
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
 * The project's tags: the card opens their list, on every plan. Auto-tag
 * starts from the list. The card shows how a run is going, and a run that
 * stopped, or inputs without tags, say so under the header.
 */
const AutoTagCard = ({
  run,
  countLabel,
  inputTerm,
  tagsCount,
  untaggedCount,
  isExpanded,
  onExpandedChange,
  onOpen,
  disabledReason,
  isLocked = false,
  children,
}: Props) => {
  const { formatMessage } = useIntl();
  const title = formatMessage(messages.tagsCardTitle);

  // No second run while one runs: the server has no lock.
  if (run && isRunning(run)) {
    return (
      <Disclosure header="static" title={title} actions={<AiLoader />}>
        <ProgressBar
          label={formatMessage(messages.progress, {
            method: formatMessage(
              METHOD_COPY[run.attributes.auto_tagging_method].title
            ),
            count: countLabel(run.attributes.inputs_count),
          })}
          value={run.attributes.progress ?? 0}
        />
      </Disclosure>
    );
  }

  const canRun = !isLocked && !disabledReason;
  const notice = !canRun ? undefined : run?.attributes.status === 'failed' ? (
    <InlineStatus
      message={formatMessage(messages.runStopped, {
        inputTerm,
        done: run.attributes.done_count ?? 0,
        total: run.attributes.inputs_count,
      })}
      action={{ label: formatMessage(messages.tryAgain), onPress: onOpen }}
    />
  ) : tagsCount > 0 && !!untaggedCount ? (
    <InlineStatus
      message={formatMessage(messages.untaggedCount, {
        inputTerm,
        count: untaggedCount,
      })}
      action={{
        label: formatMessage(messages.tagNewInputs, { inputTerm }),
        onPress: onOpen,
      }}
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
      />
    );
  }

  return (
    <Disclosure
      title={title}
      summary={
        <Badge
          icon={run?.attributes.status === 'succeeded' ? 'check-14' : undefined}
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
