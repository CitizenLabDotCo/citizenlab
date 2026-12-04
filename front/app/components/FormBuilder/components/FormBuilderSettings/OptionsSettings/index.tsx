import React from 'react';

import { Box, IconTooltip, Toggle } from '@citizenlab/cl2-component-library';

import { LIST_LAYOUT_MAX_OPTIONS } from 'components/CustomFieldsForm/constants';
import { isDropdownLayoutForced } from 'components/CustomFieldsForm/util';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import SettingToggle from '../inputs/SettingToggle';

import messages from './messages';

const inputTypesNoDropdown = ['multiselect_image', 'ranking'];

type Props = {
  editor: FieldEditor;
};

const OptionsSettings = ({ editor: { field, update, error } }: Props) => {
  const { formatMessage } = useIntl();

  const inputType = field.input_type;
  const optionCount = field.options?.length ?? 0;
  const dropdownForced = isDropdownLayoutForced(inputType, optionCount);

  const dropdownLabel = (
    <Box display="flex">
      {formatMessage(messages.displayAsDropdown)}
      <Box pl="4px">
        <IconTooltip
          placement="top-start"
          content={formatMessage(messages.displayAsDropdownTooltip)}
        />
      </Box>
    </Box>
  );

  return (
    <>
      <Box mb="24px">
        <SettingToggle
          id="random_option_ordering"
          checked={!!field.random_option_ordering}
          onChange={(checked) => update({ random_option_ordering: checked })}
          error={error('random_option_ordering')}
          label={
            <Box display="flex">
              {formatMessage(messages.randomize)}
              <Box pl="4px">
                <IconTooltip
                  placement="top-start"
                  content={formatMessage(messages.randomizeToolTip)}
                />
              </Box>
            </Box>
          }
        />
      </Box>
      {!inputTypesNoDropdown.includes(inputType) && (
        <Box mb="24px">
          {dropdownForced ? (
            <>
              {/* Saving sets `dropdown_layout`, but the field still holds
                  whatever the admin last picked, so a toggle showing that
                  would misreport how the question renders. */}
              <Toggle
                id="dropdown_layout"
                checked
                disabled
                label={dropdownLabel}
                onChange={() => {}}
              />
              <Box mt="8px">
                <Warning>
                  {formatMessage(messages.displayAsDropdownForcedWarning, {
                    count: LIST_LAYOUT_MAX_OPTIONS,
                  })}
                </Warning>
              </Box>
            </>
          ) : (
            <SettingToggle
              id="dropdown_layout"
              checked={!!field.dropdown_layout}
              onChange={(checked) => update({ dropdown_layout: checked })}
              label={dropdownLabel}
              error={error('dropdown_layout')}
            />
          )}
        </Box>
      )}
    </>
  );
};

export default OptionsSettings;
