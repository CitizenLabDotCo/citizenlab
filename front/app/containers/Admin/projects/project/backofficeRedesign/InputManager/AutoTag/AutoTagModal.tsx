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

import useLaunchAnalysisAutotagging from 'api/analysis_background_tasks/useLaunchAnalysisAutotagging';
import { IAutoTagData } from 'api/phase_auto_tags/types';
import { ParticipationMethod } from 'api/phases/types';

import inputTermMessages from 'containers/Admin/projects/project/inputTerm/messages';

import { useIntl } from 'utils/cl-intl';

import { isNoAnalysis } from './analysisErrors';
import styles from './AutoTag.module.css';
import messages from './messages';
import {
  AutoTagPlan,
  availableMethods,
  isMethodAllowed,
  MAX_EXAMPLE_TAGS,
  METHOD_COPY,
  MethodChoice,
  MIN_EXAMPLES,
  needsTags,
} from './methods';
import useAddAutoTag from './useAddAutoTag';
import useEnsureAnalysis from './useEnsureAnalysis';

interface Props {
  phaseId: string;
  participationMethod: ParticipationMethod;
  inputTerm: string;
  // The phase's main analysis; null until the first run makes it.
  analysisId: string | null;
  // The tags of the main analysis.
  autoTags: IAutoTagData[];
  // What the plan allows; each method is gated as in the AI analysis.
  plan: AutoTagPlan;
  // Called once a run started.
  onLaunched: () => void;
  onClose: () => void;
}

/**
 * The AI analysis's auto-tagging, opened from Manage: it tags all the inputs
 * of the phase's main analysis. By label and By example then pick the tags to
 * fill.
 */
const AutoTagModal = ({
  phaseId,
  participationMethod,
  inputTerm,
  analysisId,
  autoTags,
  plan,
  onLaunched,
  onClose,
}: Props) => {
  const { formatMessage } = useIntl();
  const methodLabelId = useId();
  const [method, setMethod] = useState<MethodChoice>(
    isMethodAllowed('nlp_topic', plan) ? 'nlp_topic' : 'label_classification'
  );
  const [step, setStep] = useState<'method' | 'tags'>('method');
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [failure, setFailure] = useState<'noAnalysis' | 'launch'>();
  const analysis = useEnsureAnalysis(phaseId, analysisId);
  const { mutateAsync: launchAutoTagging, isPending: isLaunching } =
    useLaunchAnalysisAutotagging();
  const newTag = useAddAutoTag(analysis.ensure, (id) =>
    setTagIds((ids) => [...ids, id])
  );

  const nouns = formatMessage(inputTermMessages.plural, { term: inputTerm });
  const noun = formatMessage(inputTermMessages.singular, { term: inputTerm });
  const methods = availableMethods(participationMethod);
  const isExample = method === 'few_shot_classification';
  const isPending = isLaunching || analysis.isPending;
  // As in the AI analysis, the tags to fill are the ones people made.
  const ownTags = autoTags.filter(
    (tag) => tag.attributes.tag_type === 'custom'
  );
  const hasExamples = (tag: IAutoTagData) =>
    !isExample || tag.attributes.total_count >= MIN_EXAMPLES;
  const isFull = isExample && tagIds.length >= MAX_EXAMPLE_TAGS;
  const canPick = (tag: IAutoTagData) =>
    hasExamples(tag) && (!isFull || tagIds.includes(tag.id));
  const pickable = ownTags
    .filter(hasExamples)
    .slice(0, isExample ? MAX_EXAMPLE_TAGS : undefined);
  const allPicked =
    pickable.length > 0 && pickable.every((tag) => tagIds.includes(tag.id));

  const launch = async () => {
    setFailure(undefined);
    try {
      const id = await analysis.ensure();
      await launchAutoTagging({
        analysisId: id,
        autoTaggingMethod: method,
        tagsIds: needsTags(method) ? tagIds : undefined,
      });
      onLaunched();
      onClose();
    } catch (error) {
      setFailure(isNoAnalysis(error) ? 'noAnalysis' : 'launch');
    }
  };

  const togglePick = (id: string, isPicked: boolean) =>
    setTagIds((ids) =>
      isPicked ? [...ids, id] : ids.filter((other) => other !== id)
    );

  const errorBanner = failure && (
    <Banner tone="error">
      {formatMessage(
        failure === 'noAnalysis' ? messages.noAnalysis2 : messages.launchFailed
      )}
    </Banner>
  );

  const methodStep = (
    <>
      {errorBanner}
      <p className={styles.note}>{formatMessage(messages.modalDescription2)}</p>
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
                isMethodAllowed(option, plan)
                  ? undefined
                  : formatMessage(messages.methodNotInPlan)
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
      {ownTags.length > 0 && (
        <div className={styles.picks}>
          <Checkbox
            isSelected={allPicked}
            isDisabled={pickable.length === 0}
            onChange={(isSelected) =>
              setTagIds(isSelected ? pickable.map((tag) => tag.id) : [])
            }
          >
            <span className={styles.pickLabel}>
              {formatMessage(messages.selectAll)}
            </span>
          </Checkbox>
          {ownTags.map((tag) => {
            const { name, total_count } = tag.attributes;
            const box = (
              <Checkbox
                isSelected={tagIds.includes(tag.id)}
                isDisabled={!canPick(tag)}
                onChange={(isSelected) => togglePick(tag.id, isSelected)}
              >
                <span className={styles.pickLabel}>
                  {isExample
                    ? formatMessage(messages.tagWithCount, {
                        name,
                        count: total_count,
                      })
                    : name}
                </span>
              </Checkbox>
            );
            return hasExamples(tag) ? (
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
        ownTags.length === 0 && (
          <p className={styles.note}>
            {formatMessage(messages.noOwnTags2, { nouns })}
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
                step === 'tags' && tagIds.length === 0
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
