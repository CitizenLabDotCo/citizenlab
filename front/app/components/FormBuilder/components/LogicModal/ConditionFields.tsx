import React from 'react';

import MultiSelect from 'design-system/__pending/MultiSelect';
import { ListBoxOption } from 'design-system/ListBox';
import NumberField from 'design-system/NumberField';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  comparesNumber,
  isNumber,
  sourceValues,
  takesValues,
} from 'components/FormBuilder/displayConditions';
import { leafValues, withValues } from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import { Leaf, Operator } from 'utils/formLogic/types';

import styles from './LogicModal.module.css';
import messages from './messages';

type Props = {
  leaf: Leaf;
  // The questions the condition can use.
  sources: IFlatCustomField[];
  operators: (source: IFlatCustomField) => Operator[];
  operatorLabel: (op: Operator, source: IFlatCustomField) => string;
  takesSeveralValues: (op: Operator) => boolean;
  // The condition for a newly picked question or operator.
  leafFor: (source: IFlatCustomField, op: Operator) => Leaf;
  onChange: (leaf: Leaf) => void;
  questionError?: string;
  answersError?: string;
};

// "If [question] [operator] [answers]": the fields of one condition.
const ConditionFields = ({
  leaf,
  sources,
  operators,
  operatorLabel,
  takesSeveralValues,
  leafFor,
  onChange,
  questionError,
  answersError,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const source = sources.find(({ id }) => id === leaf.field);
  const values = source
    ? sourceValues(source).map(({ value, option }) => ({
        id: value,
        label: option ? localize(option.title_multiloc) : value.toString(),
      }))
    : [];

  const onSourceChange = (id: string) => {
    const next = sources.find((field) => field.id === id);
    if (next) onChange(leafFor(next, operators(next)[0]));
  };

  const onOperatorChange = (op: Operator) => {
    if (!source) return;
    // Answers picked for one operator still apply to the next.
    const kept = leafValues(leaf);
    const next = leafFor(source, op);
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
    <div className={styles.fieldRow}>
      <span className={styles.rowLabel}>{formatMessage(messages.if)}</span>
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
    </div>
  );
};

export default ConditionFields;
