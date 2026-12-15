import React from 'react';

import { Box, Label } from '@citizenlab/cl2-component-library';

import { useIntl } from 'utils/cl-intl';

import { SettingError } from '../fieldEditor';
import SettingNumberInput from '../inputs/SettingNumberInput';

import messages from './messages';

type Props = {
  minCharacters: number | null | undefined;
  maxCharacters: number | null | undefined;
  onMinCharactersChange: (value: number | undefined) => void;
  onMaxCharactersChange: (value: number | undefined) => void;
  onMinCharactersBlur?: () => void;
  onMaxCharactersBlur?: () => void;
  minCharactersError?: SettingError;
  maxCharactersError?: SettingError;
};

const CharacterLimitSettings = ({
  minCharacters,
  maxCharacters,
  onMinCharactersChange,
  onMaxCharactersChange,
  onMinCharactersBlur,
  onMaxCharactersBlur,
  minCharactersError,
  maxCharactersError,
}: Props) => {
  const { formatMessage } = useIntl();
  const lowestMax =
    typeof minCharacters === 'number' && minCharacters > 0
      ? minCharacters + 1
      : 1;

  return (
    <Box mb="24px">
      <Box display="flex" alignItems="center" gap="12px" w="100%">
        <Box display="flex" w="100%">
          <Box w="100%" my="auto">
            <Label
              htmlFor="minCharactersInput"
              value={formatMessage(messages.minCharacters)}
            />
            <SettingNumberInput
              id="minCharactersInput"
              value={minCharacters}
              onChange={onMinCharactersChange}
              onBlur={onMinCharactersBlur}
              min={0}
              placeholder={formatMessage(messages.noLimit)}
              error={minCharactersError}
            />
          </Box>
        </Box>
        <Box display="flex" w="100%">
          <Box w="100%" my="auto">
            <Label
              htmlFor="maxCharactersInput"
              value={formatMessage(messages.maxCharacters)}
            />
            <SettingNumberInput
              id="maxCharactersInput"
              value={maxCharacters}
              onChange={onMaxCharactersChange}
              onBlur={onMaxCharactersBlur}
              min={lowestMax}
              placeholder={formatMessage(messages.noLimit)}
              error={maxCharactersError}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default CharacterLimitSettings;
