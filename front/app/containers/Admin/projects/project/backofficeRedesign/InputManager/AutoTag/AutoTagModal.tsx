import React, { useId, useState } from 'react';

import Badge from 'design-system/Badge';
import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import Checkbox from 'design-system/Checkbox';
import Modal from 'design-system/Modal';
import NewTagField from 'design-system/NewTagField';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import Tooltip, { TooltipTarget } from 'design-system/Tooltip';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import useStartAutoTagRun from 'api/auto_tag_runs/useStartAutoTagRun';
import { IIdeaQueryParameters } from 'api/ideas/types';
import { IInputTopicData } from 'api/input_topics/types';
import { ParticipationMethod } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import inputTermMessages from 'containers/Admin/projects/project/inputTerm/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './AutoTag.module.css';
import messages from './messages';
import {
  availableMethods,
  launchErrorMessage,
  METHOD_COPY,
  MethodChoice,
  MIN_EXAMPLES,
  needsTags,
  runMethod,
} from './methods';
import useAddTag from './useAddTag';

type Filters = IIdeaQueryParameters<string | string[]>;
type Scope = 'selected' | 'all' | 'filtered';

// Per tag, the inputs tagged by hand and those Auto-tag tagged.
export interface TagSourceCounts {
  people: Record<string, number>;
  ai: Record<string, number>;
}

interface Props {
  phaseId: string;
  projectId: string;
  participationMethod: ParticipationMethod;
  inputTerm: string;
  // The parameters of the listed inputs, and of all the phase's inputs.
  listFilters: Filters;
  allFilters: Filters;
  listedCount: number | undefined;
  allCount: number | undefined;
  isFiltered: boolean;
  // The rows ticked in the list.
  selectedIds: string[];
  // The project's tags, and per tag the inputs tagged by hand or by Auto-tag.
  tags: IInputTopicData[];
  sourceCounts: TagSourceCounts | undefined;
  onClose: () => void;
}

/** Picks which inputs to auto-tag, and how; By label and By example then pick
 * the tags to fill. The tags apply without a review. */
const AutoTagModal = ({
  phaseId,
  projectId,
  participationMethod,
  inputTerm,
  listFilters,
  allFilters,
  listedCount,
  allCount,
  isFiltered,
  selectedIds,
  tags,
  sourceCounts,
  onClose,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const scopeLabelId = useId();
  const methodLabelId = useId();
  const [scope, setScope] = useState<Scope>(
    selectedIds.length > 0 ? 'selected' : 'all'
  );
  const [method, setMethod] = useState<MethodChoice>('nlp_topic');
  const [step, setStep] = useState<'method' | 'tags'>('method');
  const [topicIds, setTopicIds] = useState<string[]>([]);
  const { mutate: start, isPending, error } = useStartAutoTagRun();
  const newTag = useAddTag(projectId, tags, (tag) =>
    setTopicIds((ids) => [...ids, tag.id])
  );

  const nouns = formatMessage(inputTermMessages.plural, { term: inputTerm });
  const noun = formatMessage(inputTermMessages.singular, { term: inputTerm });
  const methods = availableMethods(participationMethod);
  const isExample = method === 'few_shot_classification';
  const examplesOf = (tag: IInputTopicData) =>
    sourceCounts?.people[tag.id] ?? 0;
  const canPick = (tag: IInputTopicData) =>
    !isExample || examplesOf(tag) >= MIN_EXAMPLES;
  const pickable = tags.filter(canPick);
  const allPicked =
    pickable.length > 0 && pickable.every((tag) => topicIds.includes(tag.id));

  const filters =
    scope === 'selected'
      ? { ...listFilters, ideas: selectedIds }
      : scope === 'filtered'
      ? listFilters
      : allFilters;

  const launch = () =>
    start(
      {
        phaseId,
        autoTaggingMethod: runMethod(method),
        topicIds:
          method === 'platform_tags'
            ? tags.map((tag) => tag.id)
            : needsTags(method)
            ? topicIds
            : [],
        filters,
      },
      { onSuccess: onClose }
    );

  const togglePick = (id: string, isPicked: boolean) =>
    setTopicIds((ids) =>
      isPicked ? [...ids, id] : ids.filter((other) => other !== id)
    );

  const errorBanner = error && (
    <Banner tone="error">{formatMessage(launchErrorMessage(error))}</Banner>
  );

  const methodStep = (
    <>
      {errorBanner}
      <p className={styles.note}>{formatMessage(messages.modalDescription2)}</p>
      <p id={scopeLabelId} className={styles.section}>
        {formatMessage(messages.whatToTag2, { nouns })}
      </p>
      <RadioGroup
        aria-labelledby={scopeLabelId}
        orientation="horizontal"
        size="large"
        value={scope}
        onChange={(value) =>
          setScope(value === 'selected' || value === 'filtered' ? value : 'all')
        }
      >
        {selectedIds.length > 0 && (
          <Radio value="selected">
            {formatMessage(messages.selectedInputs, {
              nouns,
              count: selectedIds.length,
            })}
          </Radio>
        )}
        <Radio value="all">
          {formatMessage(messages.allInputs2, { nouns, count: allCount ?? 0 })}
        </Radio>
        <Radio
          value="filtered"
          disabledReason={
            isFiltered
              ? undefined
              : formatMessage(messages.noFiltersReason, { nouns })
          }
        >
          {isFiltered
            ? formatMessage(messages.filteredInputs3, {
                count: listedCount ?? 0,
              })
            : formatMessage(messages.noActiveFilters)}
        </Radio>
      </RadioGroup>
      <p id={methodLabelId} className={styles.section}>
        {formatMessage(messages.howToTag)}
      </p>
      <RadioGroup
        aria-labelledby={methodLabelId}
        variant="rows"
        value={method}
        onChange={(value) => {
          const picked = methods.find((option) => option === value);
          if (picked) setMethod(picked);
        }}
      >
        {methods.map((option) => {
          const { title, description, tip } = METHOD_COPY[option];
          const name = formatMessage(title);
          return (
            <Radio
              key={option}
              value={option}
              description={formatMessage(description, { nouns, noun })}
              disabledReason={
                option === 'platform_tags' && tags.length === 0
                  ? formatMessage(messages.platformNoTags)
                  : undefined
              }
            >
              {name}
              {tip && (
                <TooltipMark
                  className={styles.methodTip}
                  label={formatMessage(messages.moreAbout, { method: name })}
                  content={formatMessage(tip)}
                />
              )}
              {option === 'nlp_topic' && (
                <span className={styles.recommended}>
                  <Badge use="ai">{formatMessage(messages.recommended)}</Badge>
                </span>
              )}
            </Radio>
          );
        })}
      </RadioGroup>
    </>
  );

  const tagsStep = (
    <>
      {errorBanner}
      <div className={styles.back}>
        <Button
          variant="quietLink"
          size={24}
          icon="chevron-left-16"
          onPress={() => setStep('method')}
        >
          {formatMessage(messages.goBack)}
        </Button>
      </div>
      <p className={styles.note}>
        {formatMessage(
          isExample ? messages.exampleStepNote : messages.labelStepNote,
          { nouns }
        )}
      </p>
      {tags.length > 0 && (
        <div className={styles.picks}>
          <Checkbox
            isSelected={allPicked}
            isDisabled={pickable.length === 0}
            onChange={(isSelected) =>
              setTopicIds(isSelected ? pickable.map((tag) => tag.id) : [])
            }
          >
            <span className={styles.pickLabel}>
              {formatMessage(messages.selectAll)}
            </span>
          </Checkbox>
          {tags.map((tag) => {
            const name = localize(tag.attributes.full_title_multiloc);
            const box = (
              <Checkbox
                isSelected={topicIds.includes(tag.id)}
                isDisabled={!canPick(tag)}
                onChange={(isSelected) => togglePick(tag.id, isSelected)}
              >
                <span className={styles.pickLabel}>
                  {isExample
                    ? formatMessage(messages.tagWithCount, {
                        name,
                        count: examplesOf(tag),
                      })
                    : name}
                </span>
              </Checkbox>
            );
            return canPick(tag) ? (
              <React.Fragment key={tag.id}>{box}</React.Fragment>
            ) : (
              <Tooltip
                key={tag.id}
                content={formatMessage(messages.tooFewExamples, { nouns })}
              >
                <TooltipTarget className={styles.pickReason}>
                  {box}
                </TooltipTarget>
              </Tooltip>
            );
          })}
        </div>
      )}
      {isExample ? (
        tags.length === 0 && (
          <p className={styles.note}>
            {formatMessage(messages.noOwnTags, { nouns })}
          </p>
        )
      ) : (
        <NewTagField
          label={formatMessage(messages.addTag)}
          value={newTag.name}
          onChange={newTag.setName}
          onAdd={newTag.add}
          errorMessage={newTag.error}
          isPending={newTag.isPending}
        />
      )}
    </>
  );

  const asksForTags = step === 'method' && needsTags(method);

  return (
    <Modal
      isOpen
      size={560}
      variant="raised"
      onOpenChange={(isOpen) => {
        if (!isOpen && !isPending) onClose();
      }}
      title={formatMessage(messages.autoTag)}
      primaryAction={
        asksForTags
          ? {
              label: formatMessage(messages.continue),
              onPress: () => setStep('tags'),
              variant: 'ai',
            }
          : {
              label: formatMessage(messages.launch),
              onPress: launch,
              isPending,
              disabledReason:
                step === 'tags' && topicIds.length === 0
                  ? formatMessage(messages.pickATag)
                  : undefined,
              variant: 'ai',
            }
      }
      secondaryAction={{ label: formatMessage(messages.cancel) }}
      isCloseDisabled={isPending}
    >
      {step === 'method' ? methodStep : tagsStep}
    </Modal>
  );
};

export default AutoTagModal;
