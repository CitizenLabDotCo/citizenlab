import React from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import Menu, { MenuItem } from 'design-system/Menu';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  jumpError,
  jumpTarget,
  lacksAnswers,
} from 'components/FormBuilder/edit/jumps';
import { storedTarget } from 'components/FormBuilder/edit/logic';

import { useIntl } from 'utils/cl-intl';
import { Jump } from 'utils/formLogic/types';

import ConditionList from './ConditionList';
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
  const { pageLabel, ruleSummary } = useLogicLabels(fields);
  const { when } = jump;
  const targetId = jumpTarget(fields, jump);
  const error = jumpError(fields, page.id, jump);
  // A target that is no longer after the page, e.g. after moving the question,
  // stays shown with the error until another page is picked.
  const target = fields.find(
    (field) => field.id === targetId && field.input_type === 'page'
  );
  const options =
    target && !targets.includes(target) ? [target, ...targets] : targets;

  return (
    <RuleCard
      title={formatMessage(messages.goTo, {
        page: target ? pageLabel(target) : '…',
      })}
      icon="arrow-right-16"
      rank={rank}
      summary={ruleSummary(when, sources)}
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
      <ConditionList
        fields={fields}
        rule={when}
        sources={sources}
        onChange={(rule) => onChange({ ...jump, when: rule })}
        errorsFor={(condition) => ({
          answersError: lacksAnswers(condition)
            ? formatMessage(messages.answersError)
            : undefined,
        })}
      />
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
            {options.map((page) => (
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
