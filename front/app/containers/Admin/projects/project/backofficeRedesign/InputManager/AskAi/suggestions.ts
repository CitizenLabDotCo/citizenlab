import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

// The tag on the most inputs of the phase, which a suggestion asks about.
export const largestTagId = (tagCounts?: Record<string, number>) => {
  const largest = Object.entries(tagCounts ?? {})
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a)
    .at(0);

  return largest?.[0];
};

interface Args {
  inputTerm: string;
  selectedCount: number;
  // The name of the phase's largest tag, when its inputs are tagged.
  topTag?: string;
}

// What a new chat suggests asking: about the rows ticked in the list, or about
// what people say in the phase, on its largest tag when there is one.
const suggestionsFor = ({
  inputTerm,
  selectedCount,
  topTag,
}: Args): MessageDescriptor[] => {
  if (selectedCount > 0) {
    return [
      messages.suggestionSelectedSummary,
      messages.suggestionSelectedAsk,
      messages.suggestionSelectedWho,
    ];
  }

  const topic = topTag
    ? messages.suggestionAboutTag
    : messages.suggestionWantMost;

  return inputTerm === 'response'
    ? [messages.suggestionSurveySummary, topic, messages.suggestionSurveyWho]
    : [topic, messages.suggestionWho, messages.suggestionSummary2];
};

export default suggestionsFor;
