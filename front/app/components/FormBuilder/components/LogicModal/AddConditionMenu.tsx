import React from 'react';

import Button from 'design-system/Button';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';

import { IFlatCustomField } from 'api/custom_fields/types';

import { displaySources } from 'components/FormBuilder/displayConditions';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import useLogicLabels from './useLogicLabels';

type Props = {
  fields: IFlatCustomField[];
  // The page and its questions.
  candidates: IFlatCustomField[];
  onAdd: (field: IFlatCustomField) => void;
};

// Picks the page or question to show only for some answers.
const AddConditionMenu = ({ fields, candidates, onAdd }: Props) => {
  const { formatMessage } = useIntl();
  const { questionLabel } = useLogicLabels(fields);

  const disabledReason = (field: IFlatCustomField) => {
    if (field.logic.display) return formatMessage(messages.hasCondition);
    if (displaySources(field, fields).length === 0) {
      return formatMessage(messages.needsEarlierQuestion);
    }
    return undefined;
  };

  return (
    <MenuTrigger>
      <Button
        variant="quiet"
        size={28}
        icon="plus-16"
        data-cy="e2e-logic-add-rule"
      >
        {formatMessage(messages.addRule)}
      </Button>
      <Menu aria-label={formatMessage(messages.addRule)}>
        {candidates.map((field) => (
          <MenuItem
            key={field.id}
            id={field.id}
            disabledReason={disabledReason(field)}
            onAction={() => onAdd(field)}
          >
            {field.input_type === 'page'
              ? formatMessage(messages.thisPage)
              : questionLabel(field)}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
};

export default AddConditionMenu;
