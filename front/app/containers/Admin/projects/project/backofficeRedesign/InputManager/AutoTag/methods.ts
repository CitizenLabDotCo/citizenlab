import { AutoTaggingMethod } from 'api/auto_tag_runs/types';
import { ParticipationMethod } from 'api/phases/types';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

interface MethodCopy {
  title: MessageDescriptor;
  description: MessageDescriptor;
}

export const METHOD_COPY: Record<AutoTaggingMethod, MethodCopy> = {
  nlp_topic: {
    title: messages.nlpTopicTitle,
    description: messages.nlpTopicDescription,
  },
  label_classification: {
    title: messages.labelTitle,
    description: messages.labelDescription,
  },
  few_shot_classification: {
    title: messages.exampleTitle,
    description: messages.exampleDescription,
  },
  sentiment: {
    title: messages.sentimentTitle,
    description: messages.sentimentDescription,
  },
  controversial: {
    title: messages.controversialTitle,
    description: messages.controversialDescription,
  },
  language: {
    title: messages.languageTitle,
    description: messages.languageDescription,
  },
};

// The methods that classify inputs into tags the manager picks.
export const needsTags = (method: AutoTaggingMethod) =>
  method === 'label_classification' || method === 'few_shot_classification';

// Controversial reads likes and dislikes, which only these inputs get.
export const availableMethods = (
  participationMethod: ParticipationMethod
): AutoTaggingMethod[] => {
  const withReactions = ['ideation', 'proposals'].includes(participationMethod);
  return [
    'nlp_topic',
    'label_classification',
    'few_shot_classification',
    'sentiment',
    ...(withReactions ? (['controversial'] as const) : []),
    'language',
  ];
};

const ERROR_MESSAGES: Record<string, MessageDescriptor> = {
  already_running: messages.alreadyRunning,
  no_examples: messages.noExamples,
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
