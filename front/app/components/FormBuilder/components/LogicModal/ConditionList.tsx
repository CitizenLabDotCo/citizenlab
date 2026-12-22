import React from 'react';

import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import { builderOperators } from 'components/FormBuilder/displayConditions';
import { conditionFor } from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import {
  MAX_CONDITIONS,
  conditionsOf,
  ruleOf,
  matchOf,
} from 'utils/formLogic/conditions';
import { Condition, Rule, Match } from 'utils/formLogic/types';

import ConditionFields from './ConditionFields';
import styles from './LogicModal.module.css';
import messages from './messages';

type Props = {
  fields: IFlatCustomField[];
  rule: Rule;
  // The questions the conditions can use.
  sources: IFlatCustomField[];
  onChange: (rule: Rule) => void;
  errorsFor: (condition: Condition) => {
    questionError?: string;
    answersError?: string;
  };
};

// The conditions of a rule: one, or several that must all be true, or of
// which at least one must be true. Each row says If, And or Or.
const ConditionList = ({
  fields,
  rule,
  sources,
  onChange,
  errorsFor,
}: Props) => {
  const { formatMessage } = useIntl();
  const conditions = conditionsOf(rule);
  const match = matchOf(rule);
  // A single condition is always stored with `all`, whatever the list had.
  const update = (next: Condition[], nextMatch: Match = match) =>
    onChange(ruleOf(next.length === 1 ? 'all' : nextMatch, next));

  const add = () => {
    const source = sources.at(0);
    if (source) {
      update([
        ...conditions,
        conditionFor(source, builderOperators(source)[0]),
      ]);
    }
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
      {conditions.map((condition, index) => (
        <ConditionFields
          // Rows have no state of their own, so their place is their key.
          key={index}
          label={rowLabel(index)}
          condition={condition}
          fields={fields}
          sources={sources}
          onChange={(next) =>
            update(conditions.map((c, i) => (i === index ? next : c)))
          }
          onRemove={
            conditions.length > 1
              ? () => update(conditions.filter((_, i) => i !== index))
              : undefined
          }
          questionError={errorsFor(condition).questionError}
          answersError={errorsFor(condition).answersError}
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
