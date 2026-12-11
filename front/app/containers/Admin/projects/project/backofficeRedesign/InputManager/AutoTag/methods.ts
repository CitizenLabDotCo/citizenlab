import { AutoTaggingMethod } from 'api/auto_tag_runs/types';
import { ParticipationMethod } from 'api/phases/types';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

// The choices of the Auto-tag dialog. Platform tags classifies the inputs into
// the project's own tags: By label, with every tag of the project.
export type MethodChoice = AutoTaggingMethod | 'platform_tags';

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
  platform_tags: {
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
export const RUN_NAMES: Record<AutoTaggingMethod, MessageDescriptor> = {
  nlp_topic: messages.nlpTopicName,
  label_classification: messages.labelName,
  few_shot_classification: messages.exampleName,
  sentiment: messages.sentimentTitle,
  controversial: messages.controversialTitle,
  language: messages.languageTitle,
};

// The methods that classify inputs into tags the manager picks, on a second
// step of the dialog.
export const needsTags = (method: MethodChoice) =>
  method === 'label_classification' || method === 'few_shot_classification';

// The method a choice runs.
export const runMethod = (method: MethodChoice): AutoTaggingMethod =>
  method === 'platform_tags' ? 'label_classification' : method;

// By example learns from inputs a person tagged: a tag needs at least these.
export const MIN_EXAMPLES = 3;

// Controversial reads likes and dislikes, which only these inputs get.
export const availableMethods = (
  participationMethod: ParticipationMethod
): MethodChoice[] => {
  const withReactions = ['ideation', 'proposals'].includes(participationMethod);
  return [
    'nlp_topic',
    'label_classification',
    'few_shot_classification',
    'platform_tags',
    'sentiment',
    ...(withReactions ? (['controversial'] as const) : []),
    'language',
  ];
};

const ERROR_MESSAGES: Record<string, MessageDescriptor> = {
  already_running: messages.alreadyRunning,
  no_examples: messages.noExamples,
  name_taken: messages.nameTakenByOtherMethod,
  no_inputs: messages.noInputs,
  no_analysis: messages.noAnalysis,
};

// The first error code of a refused launch, whatever field it is on. A
// network failure has no error body.
export const launchErrorMessage = (error: unknown): MessageDescriptor => {
  if (typeof error !== 'object' || error === null || !('errors' in error)) {
    return messages.launchFailed;
  }
  const { errors } = error;
  if (typeof errors !== 'object' || errors === null) {
    return messages.launchFailed;
  }
  const codes = Object.values(errors).flatMap((details: unknown) =>
    Array.isArray(details)
      ? details.flatMap((detail: unknown) =>
          typeof detail === 'object' &&
          detail !== null &&
          'error' in detail &&
          typeof detail.error === 'string'
            ? [detail.error]
            : []
        )
      : []
  );
  const known = codes.find((code) => code in ERROR_MESSAGES);
  return known ? ERROR_MESSAGES[known] : messages.launchFailed;
};
