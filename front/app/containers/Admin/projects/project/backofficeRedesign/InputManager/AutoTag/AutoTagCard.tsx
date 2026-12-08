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
  // The auto tags there are; with none, the card starts Auto-tag.
  tagsCount: number;
  // Inputs of the phase without an auto tag.
  untaggedCount: number | undefined;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  // Opens the Auto-tag modal.
  onOpen: () => void;
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  // The plan lacks auto-tagging: a lock instead of the star.
  isLocked?: boolean;
  // The tag list, shown while the card is open.
  children: ReactNode;
}

/**
 * Starts Auto-tag, shows how a run is going, and once there are auto tags
 * opens their list. A run that stopped, or inputs without tags, say so under
 * the header.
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
  const title = formatMessage(messages.autoTag);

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
  const hasTags = canRun && tagsCount > 0;
  const notice = !canRun ? undefined : run?.attributes.status === 'failed' ? (
    <InlineStatus
      message={formatMessage(messages.runStopped, {
        inputTerm,
        done: run.attributes.done_count ?? 0,
        total: run.attributes.inputs_count,
      })}
      action={{ label: formatMessage(messages.tryAgain), onPress: onOpen }}
    />
  ) : hasTags && !!untaggedCount ? (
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

  if (hasTags) {
    return (
      <Disclosure
        title={title}
        summary={
          <Badge icon="check-14">
            {formatMessage(messages.autoTagsCount, { count: tagsCount })}
          </Badge>
        }
        notice={notice}
        isExpanded={isExpanded}
        onExpandedChange={onExpandedChange}
      >
        {children}
      </Disclosure>
    );
  }

  return (
    <Disclosure
      header="button"
      title={title}
      actionIcon={isLocked ? 'lock-16' : 'sparkles-16'}
      disabledReason={disabledReason}
      onPress={onOpen}
      notice={notice}
    />
  );
};

export default AutoTagCard;
