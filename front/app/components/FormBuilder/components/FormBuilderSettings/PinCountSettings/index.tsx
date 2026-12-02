import React from 'react';

import { Box, Label, Text } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import SettingNumberInput from '../inputs/SettingNumberInput';

import messages from './messages';

const StyledLabel = styled(Label)`
  height: 100%;
  margin-top: auto;
  margin-bottom: auto;
`;

type Props = {
  editor: FieldEditor;
};

// An empty limit means no limit, so there is no toggle.
const PinCountSettings = ({ editor }: Props) => {
  const { formatMessage } = useIntl();
  const { field, update, touch, error } = editor;

  return (
    <Box mb="24px">
      <Text color="textSecondary" mt="0" mb="8px">
        {formatMessage(messages.numberOfLocations)}
      </Text>
      <Box data-cy="e2e-pin-count-fields">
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
            placeholder={formatMessage(messages.noMinimum)}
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
            placeholder={formatMessage(messages.noLimit)}
            error={error('maximum_select_count')}
          />
        </Box>
      </Box>
    </Box>
  );
};

export default PinCountSettings;
