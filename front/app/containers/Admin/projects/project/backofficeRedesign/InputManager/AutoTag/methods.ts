import { AutoTaggingMethod } from 'api/analysis_background_tasks/types';
import { ParticipationMethod } from 'api/phases/types';

import { MessageDescriptor } from 'utils/cl-intl';
import { getMethodConfig } from 'utils/configs/participationMethodConfig';

import messages from './messages';

// The methods the Auto-tag dialog offers: those of the AI analysis's
// auto-tagging dialog.
export type MethodChoice = Exclude<AutoTaggingMethod, 'custom'>;

interface MethodCopy {
  title: MessageDescriptor;
  // Takes the input term: `nouns` (plural) and `noun`.
  description: MessageDescriptor;
  tip?: MessageDescriptor;
}

export const METHOD_COPY: Record<MethodChoice, MethodCopy> = {
  nlp_topic: {
    title: messages.nlpTopicTitle,
    description: messages.nlpTopicDescription2,
    tip: messages.nlpTopicTip,
  },
  label_classification: {
    title: messages.labelTitle,
    description: messages.labelDescription2,
    tip: messages.labelTip,
  },
  few_shot_classification: {
    title: messages.exampleTitle,
    description: messages.exampleDescription2,
    tip: messages.exampleTip,
  },
  platform_topic: {
    title: messages.platformTitle,
    description: messages.platformDescription,
  },
  sentiment: {
    title: messages.sentimentTitle,
    description: messages.sentimentDescription2,
  },
  controversial: {
    title: messages.controversialTitle,
    description: messages.controversialDescription2,
  },
  language: {
    title: messages.languageTitle,
    description: messages.languageDescription2,
  },
};

// A run's method in the line under its progress: the dialog's title without
// what it makes ("Tags: Fully automated" runs as "Fully automated").
export const RUN_NAMES: Record<MethodChoice, MessageDescriptor> = {
  nlp_topic: messages.nlpTopicName,
  label_classification: messages.labelName,
  few_shot_classification: messages.exampleName,
  platform_topic: messages.platformName,
  sentiment: messages.sentimentTitle,
  controversial: messages.controversialTitle,
  language: messages.languageTitle,
};

// The methods that classify inputs into tags the manager picks, on a second
// step of the dialog.
export const needsTags = (method: MethodChoice) =>
  method === 'label_classification' || method === 'few_shot_classification';

// By example learns from inputs a person tagged: a tag needs at least these,
// and the dialog takes at most MAX_EXAMPLE_TAGS tags.
export const MIN_EXAMPLES = 3;
export const MAX_EXAMPLE_TAGS = 10;

// Platform tags copies the tags authors picked, which only methods with a
// tags question have. Controversial reads likes and dislikes.
export const availableMethods = (
  participationMethod: ParticipationMethod
): MethodChoice[] => {
  const { supportsTopicsCustomField, supportsReactions } =
    getMethodConfig(participationMethod);

  return [
    'nlp_topic',
    'label_classification',
    'few_shot_classification',
    ...(supportsTopicsCustomField ? (['platform_topic'] as const) : []),
    'sentiment',
    ...(supportsReactions ? (['controversial'] as const) : []),
    'language',
  ];
};

// What the plan allows, as `useFeatureFlag` with `onlyCheckAllowed`.
export interface AutoTagPlan {
  analysis: boolean;
  advancedAutotagging: boolean;
}

// As in the AI analysis's auto-tagging: By label needs AI analysis, every
// other method advanced auto-tagging.
export const isMethodAllowed = (method: MethodChoice, plan: AutoTagPlan) =>
  method === 'label_classification' ? plan.analysis : plan.advancedAutotagging;
