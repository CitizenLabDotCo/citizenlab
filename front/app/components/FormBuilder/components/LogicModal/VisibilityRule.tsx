import React from 'react';

import Menu, { MenuItem } from 'design-system/Menu';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  builderOperators,
  displayLeafError,
  displaySources,
} from 'components/FormBuilder/displayConditions';

import { useIntl } from 'utils/cl-intl';
import { Condition } from 'utils/formLogic/types';

import ConditionList from './ConditionList';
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
  onChange: (display: Condition) => void;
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
  const { ruleSummary } = useLogicLabels(fields);
  const { display } = field.logic;
  const isPage = field.input_type === 'page';
  const sources = displaySources(field, fields);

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
      summary={display && ruleSummary(display, sources)}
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
      {display && (
        <ConditionList
          condition={display}
          sources={sources}
          operators={builderOperators}
          onChange={onChange}
          errorsFor={(leaf) => {
            const error = displayLeafError(leaf, sources);
            return {
              questionError:
                error === 'source'
                  ? formatMessage(messages.questionError)
                  : undefined,
              answersError:
                error === 'answers'
                  ? formatMessage(messages.answersError)
                  : undefined,
            };
          }}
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
