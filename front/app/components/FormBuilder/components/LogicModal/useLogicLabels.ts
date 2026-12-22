import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  comparesNumber,
  isMultipleChoice,
  isNumber,
  isNumberQuestion,
  conditionStatement,
  sourceValues,
} from 'components/FormBuilder/displayConditions';
import { conditionValues } from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import { conditionsOf, matchOf } from 'utils/formLogic/conditions';
import { Condition, Rule, Operator } from 'utils/formLogic/types';

import { getFieldNumbers } from '../utils';

import messages from './messages';

// The words the modal uses for pages and conditions.
const useLogicLabels = (fields: IFlatCustomField[]) => {
  const { formatMessage, formatList, formatNumber } = useIntl();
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

  // A question without a title in this language still needs a name.
  const questionLabel = (question: IFlatCustomField) =>
    localize(question.title_multiloc) ||
    formatMessage(messages.untitledQuestion, {
      number: fieldNumbers[question.id],
    });

  // An answer a condition can list: an option's title, or a scale value, with
  // its label on a matrix.
  const answerLabel = ({
    value,
    option,
    scaleLabel,
  }: ReturnType<typeof sourceValues>[number]) => {
    if (option) return localize(option.title_multiloc);
    const label = scaleLabel ? localize(scaleLabel) : '';
    return label
      ? formatMessage(messages.scaleValueWithLabel, { number: value, label })
      : value.toString();
  };

  // The question of a condition, with the statement on a matrix.
  const conditionQuestion = (
    condition: Condition,
    source: IFlatCustomField
  ) => {
    const question = questionLabel(source);
    const statement = conditionStatement(condition, source);
    return statement
      ? formatMessage(messages.questionStatement, {
          question,
          statement: localize(statement.title_multiloc),
        })
      : question;
  };

  // The label of a comparison on a number question.
  const comparisonLabel = (op: Operator) => {
    switch (op) {
      case 'lt':
        return formatMessage(messages.isLessThan);
      case 'lte':
        return formatMessage(messages.isAtMost);
      case 'gt':
        return formatMessage(messages.isMoreThan);
      case 'gte':
        return formatMessage(messages.isAtLeast);
      case 'eq':
        return formatMessage(messages.isEqualTo);
      default:
        return undefined;
    }
  };

  // The same in jumps and display conditions.
  const operatorLabel = (op: Operator, source: IFlatCustomField) => {
    if (comparesNumber(op, source)) return comparisonLabel(op) ?? op;
    switch (op) {
      case 'one_of':
        return formatMessage(messages.isOneOf);
      case 'none_of':
        return formatMessage(
          isMultipleChoice(source)
            ? messages.includesNoneOf
            : messages.isAnsweredButNot
        );
      case 'contains_any':
        return formatMessage(messages.includesAnyOf);
      case 'contains_all':
        return formatMessage(messages.includesAllOf);
      case 'contains_other_than':
        return formatMessage(messages.includesOtherThan);
      case 'present':
        return formatMessage(messages.isAnswered);
      case 'absent':
        return formatMessage(messages.isNotAnswered);
      default:
        return op;
    }
  };

  const conditionSummary = (
    condition: Condition,
    sources: IFlatCustomField[]
  ) => {
    const source = sources.find(({ id }) => id === condition.field);
    if (!source) return undefined;
    const picked = conditionValues(condition);
    const answers = isNumberQuestion(source)
      ? picked.filter(isNumber).map((value) => formatNumber(value))
      : sourceValues(source)
          .filter(({ value }) => picked.includes(value))
          .map(answerLabel);
    const question = conditionQuestion(condition, source);
    const operator = operatorLabel(condition.op, source);
    return answers.length > 0
      ? formatMessage(messages.summary, {
          question,
          operator,
          answers: formatList(answers, {
            type:
              condition.op === 'contains_all' ? 'conjunction' : 'disjunction',
          }),
        })
      : formatMessage(messages.summaryWithoutAnswers, { question, operator });
  };

  // A rule's first condition, and how many more it has.
  const ruleSummary = (rule: Rule, sources: IFlatCustomField[]) => {
    const conditions = conditionsOf(rule);
    const first = conditions.at(0);
    if (!first) return undefined;
    const summary = conditionSummary(first, sources);
    if (!summary || conditions.length === 1) return summary;
    return formatMessage(
      matchOf(rule) === 'all'
        ? messages.summaryAndMore
        : messages.summaryOrMore,
      { condition: summary, count: conditions.length - 1 }
    );
  };

  return { pageLabel, questionLabel, ruleSummary, operatorLabel, answerLabel };
};

export default useLogicLabels;
