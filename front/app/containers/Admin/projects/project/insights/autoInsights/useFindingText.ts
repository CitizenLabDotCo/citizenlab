import { Multiloc } from 'typings';

import { AutoInsightsUnit } from 'api/phase_auto_insights/types';

import useLocalize from 'hooks/useLocalize';

import useInputTermLabels from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useInputTermLabels';

import { useIntl } from 'utils/cl-intl';

import { changeFromAverage } from './findings';
import messages from './messages';

export interface FindingParts {
  unit: AutoInsightsUnit;
  count: number;
  lift: number;
  tag: Multiloc;
  answer: Multiloc;
  question: Multiloc;
}

/**
 * The words of a finding: its sentence, made from a template (not by AI), and
 * what it is counted from.
 */
const useFindingText = () => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { capitalizedTerms, termCount } = useInputTermLabels();

  const sentence = ({ unit, lift, tag, answer, question }: FindingParts) =>
    formatMessage(messages.finding, {
      unit,
      terms: capitalizedTerms,
      tag: localize(tag),
      answer: localize(answer),
      question: localize(question),
      percent: Math.round(Math.abs(changeFromAverage(lift)) * 100),
      direction: lift >= 1 ? 'more' : 'less',
    });

  const basis = ({ unit, count }: Pick<FindingParts, 'unit' | 'count'>) =>
    formatMessage(messages.basis, {
      unit,
      count,
      countLabel: termCount(count),
    });

  return { sentence, basis };
};

export default useFindingText;
