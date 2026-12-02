import React from 'react';

import { Box, IconTooltip, Label } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import SettingNumberInput from '../inputs/SettingNumberInput';
import SettingToggle from '../inputs/SettingToggle';

import messages from './messages';

const StyledLabel = styled(Label)`
  height: 100%;
  margin-top: auto;
  margin-bottom: auto;
`;

type Props = {
  editor: FieldEditor;
};

const PinCountSettings = ({ editor }: Props) => {
  const { formatMessage } = useIntl();
  const { field, update, touch, error } = editor;

  return (
    <Box mb="24px">
      <Box mb="16px" data-cy="e2e-pin-count-toggle">
        <SettingToggle
          id="select_count_enabled"
          checked={!!field.select_count_enabled}
          onChange={(checked) => update({ select_count_enabled: checked })}
          error={error('select_count_enabled')}
          label={
            <Box display="flex">
              {formatMessage(messages.limitNumberPins)}
              <Box pl="4px">
                <IconTooltip
                  placement="top-start"
                  content={formatMessage(messages.limitNumberPinsTooltip)}
                />
              </Box>
            </Box>
          }
        />
      </Box>

      {field.select_count_enabled && (
        <Box ml="16px" data-cy="e2e-pin-count-fields">
          <Box mb="8px" display="flex">
            <Box minWidth="100px" my="auto">
              <StyledLabel
                htmlFor="minimumPinsInput"
                value={formatMessage(messages.minimum)}
              />
            </Box>
            <SettingNumberInput
              id="minimumPinsInput"
              value={field.minimum_select_count}
              onChange={(value) => update({ minimum_select_count: value })}
              onBlur={() => touch('minimum_select_count')}
              min={0}
              error={error('minimum_select_count')}
            />
          </Box>
          <Box display="flex">
            <Box minWidth="100px" my="auto">
              <StyledLabel
                htmlFor="maximumPinsInput"
                value={formatMessage(messages.maximum)}
              />
            </Box>
            <SettingNumberInput
              id="maximumPinsInput"
              value={field.maximum_select_count}
              onChange={(value) => update({ maximum_select_count: value })}
              onBlur={() => touch('maximum_select_count')}
              min={field.minimum_select_count ?? undefined}
              error={error('maximum_select_count')}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default PinCountSettings;
