import React from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import Menu, { MenuItem } from 'design-system/Menu';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import { comparesNumber } from 'components/FormBuilder/displayConditions';
import {
  jumpError,
  jumpOperators,
  jumpTarget,
  leafFor,
  takesSeveralValues,
} from 'components/FormBuilder/edit/jumps';
import { storedTarget } from 'components/FormBuilder/edit/logic';

import { useIntl } from 'utils/cl-intl';
import { isLeaf } from 'utils/formLogic/conditions';
import { Jump, Operator } from 'utils/formLogic/types';

import ConditionFields from './ConditionFields';
import styles from './LogicModal.module.css';
import messages from './messages';
import RuleCard from './RuleCard';
import useLogicLabels from './useLogicLabels';

type Props = {
  fields: IFlatCustomField[];
  page: IFlatCustomField;
  jump: Jump;
  rank: number;
  isFirst: boolean;
  isLast: boolean;
  sources: IFlatCustomField[];
  targets: IFlatCustomField[];
  // The ranks of earlier rules that win for some of the same respondents.
  runsFirst: number[];
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  isHighlighted: boolean;
  onChange: (jump: Jump) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRunFirst: () => void;
  onDelete: () => void;
};

const JumpRule = ({
  fields,
  page,
  jump,
  rank,
  isFirst,
  isLast,
  sources,
  targets,
  runsFirst,
  isExpanded,
  onExpandedChange,
  isHighlighted,
  onChange,
  onMoveUp,
  onMoveDown,
  onRunFirst,
  onDelete,
}: Props) => {
  const { formatMessage, formatList } = useIntl();
  const { pageLabel, conditionSummary, comparisonLabel } =
    useLogicLabels(fields);
  const { when } = jump;
  const targetId = jumpTarget(fields, jump);
  const target = targets.find(({ id }) => id === targetId);
  const error = jumpError(fields, page.id, jump);

  const operatorLabel = (op: Operator, source: IFlatCustomField) => {
    if (comparesNumber(op, source)) return comparisonLabel(op) ?? op;
    switch (op) {
      case 'contains_any':
        return formatMessage(messages.includes);
      case 'contains_other_than':
        return formatMessage(messages.includesOtherThan);
      case 'none_of':
        return formatMessage(messages.isAnsweredButNot);
      case 'present':
        return formatMessage(messages.isAnswered);
      case 'absent':
        return formatMessage(messages.isNotAnswered);
      default:
        return formatMessage(messages.is);
    }
  };

  return (
    <RuleCard
      title={formatMessage(messages.goTo, {
        page: target ? pageLabel(target) : '…',
      })}
      icon="arrow-right-16"
      rank={rank}
      summary={
        isLeaf(when)
          ? conditionSummary(when, sources, operatorLabel)
          : undefined
      }
      isExpanded={isExpanded}
      onExpandedChange={onExpandedChange}
      isHighlighted={isHighlighted}
      menuLabel={formatMessage(messages.ruleActions)}
      menu={
        <Menu aria-label={formatMessage(messages.ruleActions)}>
          {!isFirst && (
            <MenuItem id="up" onAction={onMoveUp}>
              {formatMessage(messages.moveUp)}
            </MenuItem>
          )}
          {!isLast && (
            <MenuItem id="down" onAction={onMoveDown}>
              {formatMessage(messages.moveDown)}
            </MenuItem>
          )}
          <MenuItem id="delete" variant="danger" onAction={onDelete}>
            {formatMessage(messages.delete)}
          </MenuItem>
        </Menu>
      }
      data-cy="e2e-logic-jump-rule"
    >
      {isLeaf(when) && (
        <ConditionFields
          leaf={when}
          sources={sources}
          operators={jumpOperators}
          operatorLabel={operatorLabel}
          takesSeveralValues={takesSeveralValues}
          leafFor={leafFor}
          onChange={(leaf) => onChange({ ...jump, when: leaf })}
          answersError={
            error === 'answers'
              ? formatMessage(messages.answersError)
              : undefined
          }
        />
      )}
      <div className={styles.thenRow}>
        <span className={styles.rowLabel}>{formatMessage(messages.then)}</span>
        <div className={styles.grow}>
          <Select
            aria-label={formatMessage(messages.target)}
            size={32}
            value={target ? target.id : null}
            onChange={(key) => {
              const next = targets.find(({ id }) => id === key);
              if (next) {
                onChange({ ...jump, goto: storedTarget(fields, next.id) });
              }
            }}
            isInvalid={error === 'target'}
            errorMessage={
              error === 'target'
                ? formatMessage(messages.targetError)
                : undefined
            }
            data-cy="e2e-logic-jump-target"
          >
            {targets.map((page) => (
              <ListBoxOption key={page.id} id={page.id}>
                {pageLabel(page)}
              </ListBoxOption>
            ))}
          </Select>
        </div>
      </div>
      {runsFirst.length > 0 && (
        <Banner
          tone="neutral"
          action={
            <Button size={28} onPress={onRunFirst}>
              {formatMessage(messages.runThisFirst)}
            </Button>
          }
        >
          {formatMessage(messages.runsFirst, {
            count: runsFirst.length,
            rules: formatList(runsFirst.map(String)),
          })}
        </Banner>
      )}
    </RuleCard>
  );
};

export default JumpRule;
