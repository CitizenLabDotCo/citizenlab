import React from 'react';

import {
  Box,
  CollapsibleContainer,
  Table,
  Tbody,
  Td,
  Tr,
  colors,
} from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { contrastRatio } from 'utils/colorTones';

import messages from './messages';
import { Palette } from './types';

interface Props {
  palette: Palette;
}

// The colour pairs the sample blocks use for text and buttons.
const ContrastChecks = ({ palette }: Props) => {
  const { formatMessage, formatNumber } = useIntl();
  const { primary, secondary, text } = palette;

  const checks: { name: MessageDescriptor; ratio: number }[] = [
    {
      name: messages.textOnSoft,
      ratio: Math.min(
        contrastRatio(text, primary.soft),
        contrastRatio(text, secondary.soft)
      ),
    },
    {
      name: messages.generatedTextOnDeep,
      ratio: contrastRatio(palette.deepLabel, primary.deep),
    },
    {
      name: messages.figuresOnCards,
      ratio: contrastRatio(primary.deep, primary.soft),
    },
    {
      name: messages.buttonLabelOnPrimary,
      ratio: contrastRatio(palette.primaryLabel, primary.exact),
    },
    {
      name: messages.buttonInDeepBlock,
      ratio: contrastRatio(primary.deep, primary.pale),
    },
  ];

  return (
    <CollapsibleContainer
      title={formatMessage(messages.contrastChecks)}
      titleAs="h4"
      titleVariant="h5"
      titlePadding="12px 4px"
      titleColor={colors.primary}
      maxWidth="540px"
      mt="24px"
    >
      <Table innerBorders={{ bodyRows: true }}>
        <Tbody>
          {checks.map(({ name, ratio }) => (
            <Tr key={name.id}>
              <Td py="8px" color={colors.textSecondary}>
                <FormattedMessage {...name} />
              </Td>
              <Td py="8px">
                <Box
                  display="flex"
                  justifyContent="flex-end"
                  color={colors.textSecondary}
                >
                  <FormattedMessage
                    {...messages.ratio}
                    values={{
                      ratio: formatNumber(ratio, {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      }),
                    }}
                  />
                </Box>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </CollapsibleContainer>
  );
};

export default ContrastChecks;
