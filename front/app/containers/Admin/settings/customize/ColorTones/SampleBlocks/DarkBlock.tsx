import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { Palette } from '../types';

import { Figure, Heading, Small } from './parts';
import SampleButton from './SampleButton';
import { SampleTheme } from './sampleTheme';
import StatCard from './StatCard';

const AMBITIONS = [
  { share: 0.48, label: messages.carbonNeutral },
  { share: 0.35, label: messages.fifteenMinuteCity },
  { share: 0.62, label: messages.affordableHomes },
];

// The cards and the bar's track lift off the Deep tone towards the text on it.
const mix = (deep: string, label: string, share: number) =>
  `color-mix(in oklab, ${deep} ${share}%, ${label})`;

interface Props {
  palette: Palette;
  sampleTheme: SampleTheme;
}

const DarkBlock = ({ palette, sampleTheme }: Props) => {
  const { formatNumber } = useIntl();
  const { deep } = palette.primary;

  return (
    <Box
      p="24px"
      borderRadius={sampleTheme.blockRadius}
      bgColor={deep}
      color={palette.deepLabel}
    >
      <Heading font={sampleTheme.headingFont}>
        <FormattedMessage {...messages.darkBlockTitle} />
      </Heading>
      <Box display="flex" flexWrap="wrap" gap="8px">
        {AMBITIONS.map(({ share, label }) => (
          <StatCard
            key={label.id}
            background={mix(deep, palette.deepLabel, 88)}
            radius={sampleTheme.cardRadius}
          >
            <Figure font={sampleTheme.headingFont}>
              {formatNumber(share, { style: 'percent' })}
            </Figure>
            <Box>
              <Small font={sampleTheme.bodyFont}>
                <FormattedMessage {...label} />
              </Small>
              <Box
                height="6px"
                mt="8px"
                borderRadius="999px"
                background={mix(deep, palette.deepLabel, 70)}
              >
                <Box
                  height="100%"
                  width={`${share * 100}%`}
                  borderRadius="999px"
                  bgColor={palette.secondary.soft}
                />
              </Box>
            </Box>
          </StatCard>
        ))}
      </Box>
      <SampleButton
        background={palette.primary.pale}
        color={deep}
        radius={sampleTheme.buttonRadius}
      >
        <FormattedMessage {...messages.seeAllAmbitions} />
      </SampleButton>
    </Box>
  );
};

export default DarkBlock;
