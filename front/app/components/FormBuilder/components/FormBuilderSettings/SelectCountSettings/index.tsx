import React from 'react';

import { Box, IconTooltip, Label } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import SettingNumberInput from '../inputs/SettingNumberInput';
import SettingToggle from '../inputs/SettingToggle';

const StyledLabel = styled(Label)`
  height: 100%;
  margin-top: auto;
  margin-bottom: auto;
`;

type Props = {
  editor: FieldEditor;
  messages: {
    limit: MessageDescriptor;
    limitTooltip: MessageDescriptor;
    minimum: MessageDescriptor;
    maximum: MessageDescriptor;
  };
  inputIds: { minimum: string; maximum: string };
  dataCyPrefix?: string;
  // The most that can be selected, e.g. the number of options.
  maxCount?: number;
};

// A toggle to limit how many answers can be selected, and the limits.
const SelectCountSettings = ({
  editor,
  messages,
  inputIds,
  dataCyPrefix,
  maxCount,
}: Props) => {
  const { formatMessage } = useIntl();
  const { field, update, touch, error } = editor;
  const dataCy = (suffix: string) =>
    dataCyPrefix ? `${dataCyPrefix}-${suffix}` : undefined;

  return (
    <Box mb="24px">
      <Box mb="16px" data-cy={dataCy('toggle')}>
        <SettingToggle
          id="select_count_enabled"
          checked={!!field.select_count_enabled}
          onChange={(checked) => update({ select_count_enabled: checked })}
          error={error('select_count_enabled')}
          label={
            <Box display="flex">
              {formatMessage(messages.limit)}
              <Box pl="4px">
                <IconTooltip
                  placement="top-start"
                  content={formatMessage(messages.limitTooltip)}
                />
              </Box>
            </Box>
          }
        />
      </Box>

      {field.select_count_enabled && (
        <Box ml="16px" data-cy={dataCy('fields')}>
          <Box mb="8px" display="flex" data-cy={dataCy('minimum')}>
            <Box minWidth="100px" my="auto">
              <StyledLabel
                htmlFor={inputIds.minimum}
                value={formatMessage(messages.minimum)}
              />
            </Box>
            <SettingNumberInput
              id={inputIds.minimum}
              value={field.minimum_select_count}
              onChange={(value) => update({ minimum_select_count: value })}
              onBlur={() => touch('minimum_select_count')}
              min={0}
              max={maxCount}
              error={error('minimum_select_count')}
            />
          </Box>
          <Box display="flex" data-cy={dataCy('maximum')}>
            <Box minWidth="100px" my="auto">
              <StyledLabel
                htmlFor={inputIds.maximum}
                value={formatMessage(messages.maximum)}
              />
            </Box>
            <SettingNumberInput
              id={inputIds.maximum}
              value={field.maximum_select_count}
              onChange={(value) => update({ maximum_select_count: value })}
              onBlur={() => touch('maximum_select_count')}
              min={field.minimum_select_count ?? undefined}
              max={maxCount}
              error={error('maximum_select_count')}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default SelectCountSettings;
