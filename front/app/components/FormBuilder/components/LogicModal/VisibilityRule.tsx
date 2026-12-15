import React from 'react';

import Menu, { MenuItem } from 'design-system/Menu';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  comparesNumber,
  displayConditionError,
  displayOperators,
  displaySources,
  isMultipleChoice,
  takesValues,
} from 'components/FormBuilder/displayConditions';
import { leafFor } from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import { isLeaf } from 'utils/formLogic/conditions';
import { Leaf, Operator } from 'utils/formLogic/types';

import ConditionFields from './ConditionFields';
import styles from './LogicModal.module.css';
import messages from './messages';
import RuleCard from './RuleCard';
import useLogicLabels from './useLogicLabels';

type Props = {
  fields: IFlatCustomField[];
  // The page or question the condition shows.
  field: IFlatCustomField;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  isHighlighted: boolean;
  onChange: (display: Leaf) => void;
  onDelete: () => void;
};

const VisibilityRule = ({
  fields,
  field,
  isExpanded,
  onExpandedChange,
  isHighlighted,
  onChange,
  onDelete,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { conditionSummary, comparisonLabel } = useLogicLabels(fields);
  const { display } = field.logic;
  const isPage = field.input_type === 'page';
  const sources = displaySources(field, fields);
  const error = displayConditionError(field, fields);

  const operatorLabel = (op: Operator, source: IFlatCustomField) => {
    if (comparesNumber(op, source)) return comparisonLabel(op) ?? op;
    switch (op) {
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
      case 'present':
        return formatMessage(messages.isAnswered);
      case 'absent':
        return formatMessage(messages.isNotAnswered);
      default:
        return formatMessage(messages.isOneOf);
    }
  };

  return (
    <RuleCard
      title={
        isPage
          ? formatMessage(messages.showThisPage)
          : formatMessage(messages.show, {
              question: localize(field.title_multiloc),
            })
      }
      icon="eye-16"
      summary={
        isLeaf(display)
          ? conditionSummary(display, sources, operatorLabel)
          : undefined
      }
      isExpanded={isExpanded}
      onExpandedChange={onExpandedChange}
      isHighlighted={isHighlighted}
      menuLabel={formatMessage(messages.conditionActions)}
      menu={
        <Menu aria-label={formatMessage(messages.conditionActions)}>
          <MenuItem id="delete" variant="danger" onAction={onDelete}>
            {formatMessage(messages.delete)}
          </MenuItem>
        </Menu>
      }
      data-cy="e2e-logic-display-rule"
    >
      {isLeaf(display) && (
        <ConditionFields
          leaf={display}
          sources={sources}
          operators={displayOperators}
          operatorLabel={operatorLabel}
          takesSeveralValues={takesValues}
          leafFor={leafFor}
          onChange={onChange}
          questionError={
            error === 'source'
              ? formatMessage(messages.questionError)
              : undefined
          }
          answersError={
            error === 'answers'
              ? formatMessage(messages.answersError)
              : undefined
          }
        />
      )}
      {!isPage && field.required && (
        <p className={styles.note}>
          {formatMessage(messages.hiddenQuestionNote)}
        </p>
      )}
    </RuleCard>
  );
};

export default VisibilityRule;
