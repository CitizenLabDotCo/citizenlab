import React from 'react';

import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  MAX_CONDITIONS,
  Match,
  ruleConditions,
  ruleMatch,
  withConditions,
} from 'components/FormBuilder/edit/conditionGroups';

import { useIntl } from 'utils/cl-intl';
import { Condition, Leaf, Operator } from 'utils/formLogic/types';

import ConditionFields from './ConditionFields';
import styles from './LogicModal.module.css';
import messages from './messages';

type Props = {
  condition: Condition;
  // The questions the conditions can use.
  sources: IFlatCustomField[];
  operators: (source: IFlatCustomField) => Operator[];
  operatorLabel: (op: Operator, source: IFlatCustomField) => string;
  takesSeveralValues: (op: Operator) => boolean;
  leafFor: (source: IFlatCustomField, op: Operator, statement?: string) => Leaf;
  onChange: (condition: Condition) => void;
  errorsFor: (leaf: Leaf) => { questionError?: string; answersError?: string };
};

// The conditions of a rule: one, or several that must all be true, or of
// which at least one must be true. Each row says If, And or Or.
const ConditionList = ({
  condition,
  sources,
  operators,
  operatorLabel,
  takesSeveralValues,
  leafFor,
  onChange,
  errorsFor,
}: Props) => {
  const { formatMessage } = useIntl();
  const conditions = ruleConditions(condition);
  if (!conditions) return null;

  const match = ruleMatch(condition);
  const update = (next: Leaf[], nextMatch: Match = match) =>
    onChange(withConditions(nextMatch, next));

  const add = () => {
    const source = sources.at(0);
    if (source) update([...conditions, leafFor(source, operators(source)[0])]);
  };

  const rowLabel = (index: number) => {
    if (index === 0) return formatMessage(messages.if);
    return formatMessage(match === 'all' ? messages.and : messages.or);
  };

  return (
    <div className={styles.conditionList}>
      {conditions.length > 1 && (
        <div className={styles.matchRow}>
          <Select
            aria-label={formatMessage(messages.match)}
            size={32}
            value={match}
            onChange={(key) => {
              if (key === 'all' || key === 'any') update(conditions, key);
            }}
            data-cy="e2e-logic-condition-match"
          >
            <ListBoxOption id="all">
              {formatMessage(messages.matchAll)}
            </ListBoxOption>
            <ListBoxOption id="any">
              {formatMessage(messages.matchAny)}
            </ListBoxOption>
          </Select>
        </div>
      )}
      {conditions.map((leaf, index) => (
        <ConditionFields
          // Rows have no state of their own, so their place is their key.
          key={index}
          label={rowLabel(index)}
          leaf={leaf}
          sources={sources}
          operators={operators}
          operatorLabel={operatorLabel}
          takesSeveralValues={takesSeveralValues}
          leafFor={leafFor}
          onChange={(next) =>
            update(conditions.map((c, i) => (i === index ? next : c)))
          }
          onRemove={
            conditions.length > 1
              ? () => update(conditions.filter((_, i) => i !== index))
              : undefined
          }
          questionError={errorsFor(leaf).questionError}
          answersError={errorsFor(leaf).answersError}
        />
      ))}
      <div className={styles.addConditionRow}>
        <Button
          variant="quiet"
          size={28}
          icon="plus-16"
          onPress={add}
          disabledReason={
            conditions.length >= MAX_CONDITIONS
              ? formatMessage(messages.maxConditions, { max: MAX_CONDITIONS })
              : undefined
          }
          data-cy="e2e-logic-add-rule-condition"
        >
          {formatMessage(messages.addAnotherCondition)}
        </Button>
      </div>
    </div>
  );
};

export default ConditionList;
