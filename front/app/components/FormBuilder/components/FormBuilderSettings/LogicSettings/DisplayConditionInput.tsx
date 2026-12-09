import React from 'react';

import {
  Box,
  colors,
  IconButton,
  Select,
  Text,
} from '@citizenlab/cl2-component-library';
import { IOption } from 'typings';

import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  displayConditionError,
  DisplayOperator,
  DisplayValue,
  displayOperators,
  displaySources,
  isLeaf,
  isMultipleChoice,
  scalePointLabel,
  sourceValues,
  takesValues,
} from 'components/FormBuilder/displayConditions';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import Error from 'components/UI/Error';
import MultipleSelect from 'components/UI/MultipleSelect';

import { useIntl } from 'utils/cl-intl';
import { Leaf } from 'utils/formLogic/types';

import { getFieldNumbers } from '../../utils';

import messages from './messages';

type Props = {
  field: IFlatCustomField;
  fields: IFlatCustomField[];
  onLogicChange: (logic: LogicType) => void;
  validationError: string | undefined;
};

// "Show this question/page when [question] [is one of] [answers]": one
// condition on an earlier question.
const DisplayConditionInput = ({
  field,
  fields,
  onLogicChange,
  validationError,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const isPage = field.input_type === 'page';
  const sources = displaySources(field, fields);
  const { display, ...otherLogic } = field.logic;
  const fieldNumbers = getFieldNumbers(fields);

  const setDisplay = (leaf: Leaf | undefined) => {
    onLogicChange(leaf ? { ...otherLogic, display: leaf } : otherLogic);
  };

  const valueLabel = (
    source: IFlatCustomField,
    { value, option }: DisplayValue
  ) => {
    if (option) return localize(option.title_multiloc);
    if (typeof value === 'string') return value;
    return localize(scalePointLabel(source, value)) || value.toString();
  };

  const valueOptions = (source: IFlatCustomField): IOption[] =>
    sourceValues(source).map((displayValue) => ({
      value: displayValue.value,
      label: valueLabel(source, displayValue),
    }));

  // A new condition, or a new question for it: the first operator that
  // needs no answers, so the condition is complete right away.
  const leafFor = (source: IFlatCustomField): Leaf => {
    const operators = displayOperators(source);
    const op =
      operators.find((operator) => !takesValues(operator)) ?? operators[0];
    return { field: source.id, op };
  };

  const heading = (
    <Text mt="0px" mb="8px" fontWeight="bold" color="coolGrey600">
      {formatMessage(
        isPage ? messages.showPageWhen : messages.showQuestionWhen
      )}
    </Text>
  );

  const removeButton = (
    <IconButton
      // The builder is a form: without a type, the button would save it.
      buttonType="button"
      iconName="delete"
      a11y_buttonActionMessage={formatMessage(messages.removeCondition)}
      onClick={() => setDisplay(undefined)}
      iconColor={colors.coolGrey600}
      iconColorOnHover={colors.black}
      data-cy="e2e-remove-display-condition"
    />
  );

  // Saving only accepts a single condition, so nothing else reaches the builder.
  if (!display || !isLeaf(display)) {
    const firstSource = sources.at(0);
    return (
      <Box mb="24px" data-cy="e2e-display-condition">
        {heading}
        {firstSource ? (
          <Box display="flex" alignItems="center">
            <Text m="0px" color="coolGrey600" fontSize="s" fontStyle="italic">
              {formatMessage(
                isPage ? messages.alwaysShownPage : messages.alwaysShownQuestion
              )}
            </Text>
            <Box ml="auto">
              <ButtonWithLink
                buttonStyle="text"
                icon="plus-circle"
                padding="0px"
                onClick={() => setDisplay(leafFor(firstSource))}
                data-cy="e2e-add-display-condition"
              >
                {formatMessage(messages.addCondition)}
              </ButtonWithLink>
            </Box>
          </Box>
        ) : (
          <Text m="0px" color="coolGrey600" fontSize="s" fontStyle="italic">
            {formatMessage(
              isPage ? messages.noSourcesPage : messages.noSourcesQuestion
            )}
          </Text>
        )}
      </Box>
    );
  }

  const source = sources.find(({ id }) => id === display.field);
  const operatorOptions: IOption[] = source
    ? displayOperators(source).map((op) => ({
        value: op,
        label: formatMessage(
          op === 'none_of' && isMultipleChoice(source)
            ? messages.noneOfMultipleChoice
            : messages[op]
        ),
      }))
    : [];
  const sourceOptions: IOption[] = sources.map((source) => ({
    value: source.id,
    label: `${fieldNumbers[source.id]}. ${localize(source.title_multiloc)}`,
  }));
  const answerOptions = source ? valueOptions(source) : [];
  const selectedValues: unknown[] = Array.isArray(display.value)
    ? display.value
    : [];
  const selectedAnswers = answerOptions.filter(({ value }) =>
    selectedValues.includes(value)
  );

  const onSourceChange = ({ value }: IOption) => {
    const newSource = sources.find(({ id }) => id === value);
    if (newSource) setDisplay(leafFor(newSource));
  };

  const onOperatorChange = ({ value }: { value: DisplayOperator }) => {
    if (!takesValues(value)) {
      setDisplay({ field: display.field, op: value });
      return;
    }
    // Answers picked for one list operator still apply to the next.
    const firstAnswer = answerOptions.at(0);
    const values =
      selectedValues.length > 0
        ? selectedValues
        : firstAnswer
        ? [firstAnswer.value]
        : [];
    setDisplay({ field: display.field, op: value, value: values });
  };

  return (
    <Box mb="24px" data-cy="e2e-display-condition">
      {heading}
      <Box display="flex" flexDirection="column" gap="12px">
        <Box display="flex" gap="8px" alignItems="flex-end">
          <Box flexGrow={1}>
            <Select
              id={`display-condition-question-${field.id}`}
              label={formatMessage(messages.questionLabel)}
              value={source ? display.field : null}
              options={sourceOptions}
              onChange={onSourceChange}
              dataCy="e2e-display-condition-question"
            />
          </Box>
          <Box mb="8px">{removeButton}</Box>
        </Box>
        {source && (
          <Select
            id={`display-condition-operator-${field.id}`}
            label={formatMessage(messages.operatorLabel)}
            value={display.op}
            options={operatorOptions}
            onChange={onOperatorChange}
            dataCy="e2e-display-condition-operator"
          />
        )}
        {source && takesValues(display.op) && (
          <MultipleSelect
            label={formatMessage(messages.answersLabel)}
            value={selectedAnswers}
            options={answerOptions}
            onChange={(options) =>
              setDisplay({
                ...display,
                value: options.map(({ value }) => value),
              })
            }
            inputId={`display-condition-answers-${field.id}`}
          />
        )}
        {validationError && displayConditionError(field, fields) && (
          <Error
            marginTop="0px"
            text={validationError}
            scrollIntoView={false}
          />
        )}
        {!isPage && field.required && (
          <Text m="0px" color="coolGrey600" fontSize="s">
            {formatMessage(messages.hiddenQuestionNote)}
          </Text>
        )}
      </Box>
    </Box>
  );
};

export default DisplayConditionInput;
