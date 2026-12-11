import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import CheckLabel from '../_themed/CheckLabel';
import fluid from '../_themed/fluid';
import LinkButton from '../_themed/LinkButton';
import { ThemedText } from '../_themed/ThemedText';
import { grey, ViewBase } from '../_themed/view';

import { ViewLink } from './layout';

type Props = ViewBase & {
  label?: string;
  text?: string;
  link?: ViewLink;
};

// What changed, in a card of the widget's card tone in every combination, so it never
// vanishes into a dark panel.
const ChangeBox = ({
  widgetTheme,
  surface,
  fonts,
  width,
  label,
  text,
  link,
}: Props) => {
  const calm = widgetTheme === 'calm';

  return (
    <Box
      as="aside"
      display="flex"
      flexDirection="column"
      alignItems="flex-start"
      gap={calm ? '0' : '16px'}
      p={calm ? '24px' : fluid(20, 2.2, 32, width)}
      borderRadius={
        { friendly: '16px', calm: '12px', civic: '4px' }[widgetTheme]
      }
      bgColor={surface.card}
    >
      {label && (
        <Box mb={calm ? '8px' : '0'}>
          <CheckLabel widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
            {label}
          </CheckLabel>
        </Box>
      )}
      {text && (
        <ThemedText
          textStyle={{
            font: fonts.reading,
            size: '18px',
            lineHeight: calm ? '28px' : '26px',
            color: grey(surface, 'body'),
          }}
          style={{
            maxWidth: calm ? '48ch' : '34ch',
            marginBottom: calm && link ? '20px' : undefined,
          }}
        >
          {text}
        </ThemedText>
      )}
      {link && (
        <Box mt={calm ? '0' : '8px'}>
          <LinkButton
            widgetTheme={widgetTheme}
            surface={surface}
            fonts={fonts}
            label={link.label}
            target={link.target}
          />
        </Box>
      )}
    </Box>
  );
};

export default ChangeBox;
