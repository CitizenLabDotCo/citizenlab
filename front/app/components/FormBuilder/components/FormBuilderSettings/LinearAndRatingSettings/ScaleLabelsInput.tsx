import React, { useState } from 'react';

import {
  Box,
  Label,
  IconTooltip,
  Input,
  LocaleSwitcher,
} from '@citizenlab/cl2-component-library';
import styled from 'styled-components';
import { SupportedLocale } from 'typings';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';

import messages from './messages';

const StyledLabel = styled(Label)`
  margin-top: auto;
  margin-bottom: auto;
`;

const scaleLabelAttributes = [
  'linear_scale_label_1_multiloc',
  'linear_scale_label_2_multiloc',
  'linear_scale_label_3_multiloc',
  'linear_scale_label_4_multiloc',
  'linear_scale_label_5_multiloc',
  'linear_scale_label_6_multiloc',
  'linear_scale_label_7_multiloc',
  'linear_scale_label_8_multiloc',
  'linear_scale_label_9_multiloc',
  'linear_scale_label_10_multiloc',
  'linear_scale_label_11_multiloc',
] as const;

// Enter would otherwise submit, which closes the settings.
const preventEnter = (event: React.KeyboardEvent) => {
  if (event.key === 'Enter') event.preventDefault();
};

interface Props {
  editor: FieldEditor;
  locales: SupportedLocale[];
  platformLocale: SupportedLocale;
}

const ScaleLabelsInput = ({
  editor: { field, update },
  locales,
  platformLocale,
}: Props) => {
  const [selectedLocale, setSelectedLocale] =
    useState<SupportedLocale>(platformLocale);
  const { formatMessage } = useIntl();

  return (
    <>
      <Box
        justifyContent="space-between"
        display="flex"
        flexWrap="wrap"
        gap="12px"
        mr="0px"
        my="16px"
      >
        <StyledLabel>
          {formatMessage(messages.labels)}
          <IconTooltip
            maxTooltipWidth={250}
            content={formatMessage(messages.labelsTooltipContent)}
          />
        </StyledLabel>
        <Box>
          <LocaleSwitcher
            onSelectedLocaleChange={(locale: SupportedLocale) =>
              setSelectedLocale(locale)
            }
            locales={locales}
            selectedLocale={selectedLocale}
          />
        </Box>
      </Box>
      {scaleLabelAttributes
        .slice(0, field.maximum ?? 0)
        .map((attribute, index) => {
          const labelMultiloc = field[attribute];

          return (
            <Box display="flex" gap="36px" marginBottom="16px" key={attribute}>
              <Box mt="12px">
                <Label value={(index + 1).toString()} />
              </Box>
              <Input
                className={`e2e-linear-scale-label`}
                type="text"
                value={labelMultiloc?.[selectedLocale]}
                onChange={(value) => {
                  update({
                    [attribute]: { ...labelMultiloc, [selectedLocale]: value },
                  });
                }}
                onKeyDown={preventEnter}
              />
            </Box>
          );
        })}
    </>
  );
};

export default ScaleLabelsInput;
