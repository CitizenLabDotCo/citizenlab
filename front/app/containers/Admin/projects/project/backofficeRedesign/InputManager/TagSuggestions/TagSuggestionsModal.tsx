import React, { useState } from 'react';

import Modal, { DialogAction } from 'design-system/Modal';
import Spinner from 'design-system/Spinner';

import { IIdeaQueryParameters } from 'api/ideas/types';
import useAcceptTagSuggestions from 'api/tag_suggestion_runs/useAcceptTagSuggestions';
import useStartTagSuggestionRun from 'api/tag_suggestion_runs/useStartTagSuggestionRun';
import useTagSuggestionRun from 'api/tag_suggestion_runs/useTagSuggestionRun';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import {
  initialSelection,
  keptCount,
  keptGroups,
  labelGroups,
  Selection,
} from './selection';
import SuggestionSection from './SuggestionSection';
import styles from './TagSuggestions.module.css';
import 'design-system/tokens.css';

interface Props {
  phaseId: string;
  // The parameters the list is shown with: the run reads the same inputs.
  filters: IIdeaQueryParameters<string | string[]>;
  listedCount: number;
  countLabel: (count: number) => string;
  tagLabels: Map<string, string>;
  onClose: () => void;
}

// AI suggests project tags for the listed inputs; the manager reviews and applies them.
const TagSuggestionsModal = ({
  phaseId,
  filters,
  listedCount,
  countLabel,
  tagLabels,
  onClose,
}: Props) => {
  const { formatMessage } = useIntl();
  const proposesNewTags = useFeatureFlag({ name: 'advanced_autotagging' });
  const [runId, setRunId] = useState<string>();
  // Unset until the manager changes something: every suggestion starts ticked.
  const [changedSelection, setChangedSelection] = useState<Selection>();
  const start = useStartTagSuggestionRun();
  const accept = useAcceptTagSuggestions();
  const { data: run, isError: runLost } = useTagSuggestionRun(runId);

  const attributes = run?.data.attributes;
  const status = attributes?.status;
  const view = !runId
    ? 'intro'
    : runLost || status === 'failed'
    ? 'failed'
    : status === 'succeeded'
    ? 'review'
    : 'running';

  const labeled = labelGroups(attributes?.suggestions ?? [], tagLabels);
  const groups = [...labeled.existing, ...labeled.new].map(
    ({ group }) => group
  );
  const selection = changedSelection ?? initialSelection(groups);
  const count = keptCount(selection);
  const hasTagsToSuggest = tagLabels.size > 0 || proposesNewTags;

  const startRun = () =>
    start.mutate(
      { phaseId, filters },
      {
        onSuccess: (startedRun) => {
          setChangedSelection(undefined);
          setRunId(startedRun.data.id);
        },
      }
    );

  const applyAction: DialogAction | undefined =
    run && groups.length > 0
      ? {
          label: formatMessage(messages.apply, { count }),
          isDisabled: count === 0,
          isPending: accept.isPending,
          onPress: () =>
            accept.mutate(
              {
                runId: run.data.id,
                suggestions: keptGroups(groups, selection),
              },
              { onSuccess: onClose }
            ),
        }
      : undefined;
  const startAction: DialogAction = {
    label: formatMessage(
      view === 'failed' ? messages.tryAgain : messages.start
    ),
    onPress: startRun,
    isPending: start.isPending,
  };
  const primaryAction = {
    intro: hasTagsToSuggest ? startAction : undefined,
    failed: startAction,
    review: applyAction,
    running: undefined,
  }[view];

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      title={formatMessage(messages.title)}
      primaryAction={primaryAction}
      secondaryAction={{
        label: formatMessage(
          view === 'review' && groups.length > 0
            ? messages.cancel
            : messages.close
        ),
      }}
    >
      {view === 'intro' && (
        <p className={styles.text}>
          {hasTagsToSuggest ? (
            <>
              {formatMessage(messages.intro, {
                countLabel: countLabel(listedCount),
              })}{' '}
              {proposesNewTags && formatMessage(messages.introNewTags)}
            </>
          ) : (
            formatMessage(messages.noTagsYet)
          )}
        </p>
      )}

      {start.isError && (
        <p className={styles.error} role="alert">
          {formatMessage(messages.startFailed)}
        </p>
      )}

      {view === 'running' && (
        <div className={styles.progress} role="status">
          <Spinner />
          <span className={styles.text}>
            {formatMessage(messages.running, {
              countLabel: countLabel(attributes?.inputs_count ?? listedCount),
            })}
          </span>
        </div>
      )}

      {view === 'failed' && (
        <p className={styles.error} role="alert">
          {formatMessage(messages.failed)}
        </p>
      )}

      {view === 'review' && attributes && (
        <>
          {attributes.inputs_count < attributes.total_count && (
            <p className={styles.text}>
              {formatMessage(messages.capped, {
                countLabel: countLabel(attributes.inputs_count),
              })}
            </p>
          )}
          {groups.length === 0 && (
            <p className={styles.text}>
              {formatMessage(messages.noSuggestions)}
            </p>
          )}
          <SuggestionSection
            title={formatMessage(messages.existingTags)}
            groups={labeled.existing}
            selection={selection}
            inputTitles={attributes.input_titles ?? {}}
            countLabel={countLabel}
            onChange={setChangedSelection}
          />
          <SuggestionSection
            title={formatMessage(messages.newTags)}
            note={formatMessage(messages.newTagsInternal)}
            groups={labeled.new}
            selection={selection}
            inputTitles={attributes.input_titles ?? {}}
            countLabel={countLabel}
            onChange={setChangedSelection}
          />
          {accept.isError && (
            <p className={styles.error} role="alert">
              {formatMessage(messages.applyFailed)}
            </p>
          )}
        </>
      )}
    </Modal>
  );
};

export default TagSuggestionsModal;
