import React from 'react';

import AiLoader from 'design-system/AiLoader';
import Badge from 'design-system/Badge';
import Disclosure from 'design-system/Disclosure';
import ProgressBar from 'design-system/ProgressBar';

import { IAutoTagRunData, isRunning } from 'api/auto_tag_runs/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { METHOD_COPY } from './methods';

interface Props {
  run: IAutoTagRunData | null | undefined;
  countLabel: (count: number) => string;
  onOpen: () => void;
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  // The plan lacks auto-tagging: a lock instead of the star.
  isLocked?: boolean;
}

/** Opens the Auto-tag modal, and shows how the latest run is going. */
const AutoTagCard = ({
  run,
  countLabel,
  onOpen,
  disabledReason,
  isLocked = false,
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

  const summary =
    run?.attributes.status === 'succeeded' ? (
      <Badge icon="check-14" tone="selected">
        {formatMessage(messages.autoTagsCount, {
          count: run.attributes.tags_count ?? 0,
        })}
      </Badge>
    ) : run?.attributes.status === 'failed' ? (
      <Badge>{formatMessage(messages.lastRunFailed)}</Badge>
    ) : undefined;

  return (
    <Disclosure
      header="button"
      title={title}
      summary={summary}
      actionIcon={isLocked ? 'lock-16' : 'sparkles-16'}
      disabledReason={disabledReason}
      onPress={onOpen}
    />
  );
};

export default AutoTagCard;
