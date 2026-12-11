import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import { sourceValues } from 'components/FormBuilder/displayConditions';
import { leafValues } from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import { Leaf, Operator } from 'utils/formLogic/types';

import { getFieldNumbers } from '../utils';

import messages from './messages';

// The words the modal uses for pages and conditions.
const useLogicLabels = (fields: IFlatCustomField[]) => {
  const { formatMessage, formatList } = useIntl();
  const localize = useLocalize();
  const fieldNumbers = getFieldNumbers(fields);

  const pageLabel = (page: IFlatCustomField) => {
    if (page.key === 'form_end') return formatMessage(messages.ending);
    const title = localize(page.title_multiloc);
    const number = fieldNumbers[page.id];
    return title
      ? formatMessage(messages.pageTitle, { number, title })
      : formatMessage(messages.untitledPage, { number });
  };

  const conditionSummary = (
    leaf: Leaf,
    sources: IFlatCustomField[],
    operatorLabel: (op: Operator, source: IFlatCustomField) => string
  ) => {
    const source = sources.find(({ id }) => id === leaf.field);
    if (!source) return undefined;
    const picked = leafValues(leaf);
    const answers = sourceValues(source)
      .filter(({ value }) => picked.includes(value))
      .map(({ value, option }) =>
        option ? localize(option.title_multiloc) : value.toString()
      );
    const question = localize(source.title_multiloc);
    const operator = operatorLabel(leaf.op, source);
    return answers.length > 0
      ? formatMessage(messages.summary, {
          question,
          operator,
          answers: formatList(answers, { type: 'disjunction' }),
        })
      : formatMessage(messages.summaryWithoutAnswers, { question, operator });
  };

  return { pageLabel, conditionSummary };
};

export default useLogicLabels;
