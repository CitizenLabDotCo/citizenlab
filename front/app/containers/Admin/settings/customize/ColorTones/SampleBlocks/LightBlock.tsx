import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { Palette } from '../types';

import { Figure, Heading, Small } from './parts';
import SampleButton from './SampleButton';
import { SampleTheme } from './sampleTheme';
import StatCard from './StatCard';

const Highlight = styled.span<{ underlineColor: string }>`
  text-decoration: underline;
  text-decoration-color: ${({ underlineColor }) => underlineColor};
  text-decoration-thickness: 0.12em;
  text-underline-offset: 0.16em;
`;

interface Props {
  palette: Palette;
  sampleTheme: SampleTheme;
}

const LightBlock = ({ palette, sampleTheme }: Props) => {
  const { formatMessage, formatNumber } = useIntl();
  const stats = [
    { figure: formatNumber(6838), label: messages.registeredResidents },
    { figure: formatNumber(10), label: messages.projectsOpenNow },
    { figure: formatNumber(2400), label: messages.ideasAndVotes },
  ];

  return (
    <Box
      p="24px"
      borderRadius={sampleTheme.blockRadius}
      bgColor={palette.primary.pale}
      color={palette.text}
    >
      <Heading font={sampleTheme.headingFont}>
        <FormattedMessage
          {...messages.lightBlockTitle}
          values={{
            highlight: (
              <Highlight underlineColor={palette.secondary.exact}>
                {formatMessage(messages.lightBlockTitleHighlight)}
              </Highlight>
            ),
          }}
        />
      </Heading>
      <Box display="flex" flexWrap="wrap" gap="8px">
        {stats.map(({ figure, label }) => (
          <StatCard
            key={label.id}
            background={palette.primary.soft}
            radius={sampleTheme.cardRadius}
          >
            <Figure font={sampleTheme.headingFont}>
              <Box as="span" color={palette.primary.deep}>
                {figure}
              </Box>
            </Figure>
            <Small font={sampleTheme.bodyFont}>
              <FormattedMessage {...label} />
            </Small>
          </StatCard>
        ))}
      </Box>
      <SampleButton
        background={palette.primary.exact}
        color={palette.primaryLabel}
        radius={sampleTheme.buttonRadius}
      >
        <FormattedMessage {...messages.exploreProjects} />
      </SampleButton>
    </Box>
  );
};

export default LightBlock;
