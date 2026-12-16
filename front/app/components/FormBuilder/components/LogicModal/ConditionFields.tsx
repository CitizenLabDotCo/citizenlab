import React from 'react';

import MultiSelect from 'design-system/__pending/MultiSelect';
import IconButton from 'design-system/IconButton';
import { ListBoxOption } from 'design-system/ListBox';
import NumberField from 'design-system/NumberField';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  comparesNumber,
  isMatrix,
  isNumber,
  sourceValues,
  takesValues,
} from 'components/FormBuilder/displayConditions';
import { leafValues, withValues } from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import { Leaf, Operator } from 'utils/formLogic/types';

import styles from './LogicModal.module.css';
import messages from './messages';
import useLogicLabels from './useLogicLabels';

type Props = {
  // If, And or Or.
  label: string;
  leaf: Leaf;
  // The questions the condition can use.
  sources: IFlatCustomField[];
  operators: (source: IFlatCustomField) => Operator[];
  operatorLabel: (op: Operator, source: IFlatCustomField) => string;
  takesSeveralValues: (op: Operator) => boolean;
  // The condition for a newly picked question or operator, on the given
  // statement of a matrix.
  leafFor: (source: IFlatCustomField, op: Operator, statement?: string) => Leaf;
  onChange: (leaf: Leaf) => void;
  // Only when the rule has other conditions.
  onRemove?: () => void;
  questionError?: string;
  answersError?: string;
};

// "If [question] ([statement]) [operator] [answers]": the fields of one
// condition. A condition on a matrix is on one of its statements.
const ConditionFields = ({
  label,
  leaf,
  sources,
  operators,
  operatorLabel,
  takesSeveralValues,
  leafFor,
  onChange,
  onRemove,
  questionError,
  answersError,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { answerLabel } = useLogicLabels(sources);
  const source = sources.find(({ id }) => id === leaf.field);
  const values = source
    ? sourceValues(source).map((value) => ({
        id: value.value,
        label: answerLabel(value),
      }))
    : [];
  const statements =
    source && isMatrix(source) ? source.matrix_statements ?? [] : [];

  const onSourceChange = (id: string) => {
    const next = sources.find((field) => field.id === id);
    if (next) onChange(leafFor(next, operators(next)[0]));
  };

  const onOperatorChange = (op: Operator) => {
    if (!source) return;
    // Answers picked for one operator still apply to the next.
    const kept = leafValues(leaf);
    const next = leafFor(source, op, leaf.statement);
    onChange(
      takesValues(op) && kept.length > 0
        ? withValues(next, takesSeveralValues(op) ? kept : kept.slice(0, 1))
        : next
    );
  };

  // Without a number, the condition has no value (saving refuses it).
  const onNumberChange = (number: number) => {
    const { value: _, ...withoutValue } = leaf;
    onChange(Number.isNaN(number) ? withoutValue : withValues(leaf, [number]));
  };

  const valueOptions = values.map(({ id, label }) => (
    <ListBoxOption key={id} id={id}>
      {label}
    </ListBoxOption>
  ));

  return (
    <div
      className={
        onRemove ? `${styles.fieldRow} ${styles.removableRow}` : styles.fieldRow
      }
    >
      <span className={styles.rowLabel}>{label}</span>
      <div className={styles.conditionFields}>
        <Select
          aria-label={formatMessage(messages.question)}
          size={32}
          value={source ? leaf.field : null}
          onChange={(key) => typeof key === 'string' && onSourceChange(key)}
          isInvalid={!!questionError}
          errorMessage={questionError}
          data-cy="e2e-logic-condition-question"
        >
          {sources.map((field) => (
            <ListBoxOption key={field.id} id={field.id}>
              {localize(field.title_multiloc)}
            </ListBoxOption>
          ))}
        </Select>
        {statements.length > 0 && (
          <Select
            aria-label={formatMessage(messages.statement)}
            size={32}
            value={
              statements.some(({ id }) => id === leaf.statement)
                ? leaf.statement
                : null
            }
            onChange={(key) =>
              typeof key === 'string' && onChange({ ...leaf, statement: key })
            }
            isInvalid={!!questionError}
            data-cy="e2e-logic-condition-statement"
          >
            {statements.map((statement) => (
              <ListBoxOption key={statement.id} id={statement.id}>
                {localize(statement.title_multiloc)}
              </ListBoxOption>
            ))}
          </Select>
        )}
        {source && (
          <div className={styles.operatorRow}>
            <div className={styles.grow}>
              <Select
                aria-label={formatMessage(messages.operator)}
                size={32}
                value={leaf.op}
                onChange={(key) => {
                  const op = operators(source).find((o) => o === key);
                  if (op) onOperatorChange(op);
                }}
                data-cy="e2e-logic-condition-operator"
              >
                {operators(source).map((op) => (
                  <ListBoxOption key={op} id={op}>
                    {operatorLabel(op, source)}
                  </ListBoxOption>
                ))}
              </Select>
            </div>
            {takesValues(leaf.op) && (
              <div className={styles.grow}>
                {comparesNumber(leaf.op, source) ? (
                  <NumberField
                    aria-label={formatMessage(messages.number)}
                    size={32}
                    hideStepButtons
                    value={isNumber(leaf.value) ? leaf.value : NaN}
                    onChange={onNumberChange}
                    isInvalid={!!answersError}
                    errorMessage={
                      answersError
                        ? formatMessage(messages.numberError)
                        : undefined
                    }
                  />
                ) : takesSeveralValues(leaf.op) ? (
                  <MultiSelect
                    aria-label={formatMessage(messages.answers)}
                    size={32}
                    value={leafValues(leaf)}
                    onChange={(keys) =>
                      onChange(
                        withValues(
                          leaf,
                          values
                            .map(({ id }) => id)
                            .filter((id) => keys.includes(id))
                        )
                      )
                    }
                    isInvalid={!!answersError}
                    errorMessage={answersError}
                    data-cy="e2e-logic-condition-answers"
                  >
                    {valueOptions}
                  </MultiSelect>
                ) : (
                  <Select
                    aria-label={formatMessage(messages.answer)}
                    size={32}
                    value={leafValues(leaf).at(0) ?? null}
                    onChange={(key) => {
                      const value = values.find(({ id }) => id === key);
                      if (value) onChange(withValues(leaf, [value.id]));
                    }}
                    isInvalid={!!answersError}
                    errorMessage={answersError}
                    data-cy="e2e-logic-condition-answer"
                  >
                    {valueOptions}
                  </Select>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      {onRemove && (
        <IconButton
          icon="x-16"
          aria-label={formatMessage(messages.removeCondition)}
          onPress={onRemove}
          data-cy="e2e-logic-remove-condition"
        />
      )}
    </div>
  );
};

export default ConditionFields;
