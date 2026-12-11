import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Footnote from '../_themed/Footnote';
import Header from '../_themed/Header';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';
import Percentage from './Percentage';
import ProgressBar from './ProgressBar';

// Every commitment in one card, divided by hairlines: the text on the left, its status,
// percentage and bar on the right. The count never changes the layout. The sizes are the
// design's own.
const Calm = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  intro,
  footnote,
  ambitions,
}: LayoutProps) => {
  const size = sizeOf(width);
  const phone = size === 'phone';
  const hasHeader = !!(eyebrow || title || titleHighlight || intro);
  const line = `1px solid ${grey(surface, 'line')}`;

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Header
        widgetTheme={widgetTheme}
        surface={surface}
        fonts={fonts}
        width={width}
        eyebrow={eyebrow}
        title={title}
        titleHighlight={titleHighlight}
        intro={intro}
      />
      <Box
        as="ul"
        m="0"
        mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}
        px={phone ? '20px' : '24px'}
        py="0"
        borderRadius="12px"
        bgColor={surface.card}
        style={{ listStyle: 'none' }}
      >
        {ambitions.map((ambition, index) => (
          <Box
            as="li"
            key={ambition.key}
            py="24px"
            borderTop={index > 0 ? line : undefined}
            style={{
              display: phone ? 'flex' : 'grid',
              flexDirection: 'column',
              gap: phone ? '20px' : size === 'tablet' ? '48px' : '80px',
              gridTemplateColumns:
                size === 'tablet'
                  ? 'minmax(0, 1fr) 240px'
                  : 'minmax(0, 1fr) 320px',
              alignItems: phone ? undefined : 'center',
            }}
          >
            <div>
              <ThemedTitle
                as="h3"
                textStyle={{
                  font: fonts.text,
                  size: '20px',
                  lineHeight: '24px',
                  weight: 500,
                  letterSpacing: '-0.01em',
                  color: surface.text,
                }}
                style={{ marginBottom: '8px' }}
              >
                {ambition.title}
              </ThemedTitle>
              {ambition.description && (
                <ThemedText
                  textStyle={{
                    font: fonts.reading,
                    size: '18px',
                    lineHeight: '28px',
                    color: grey(surface, 'body'),
                  }}
                  style={{ maxWidth: '52ch' }}
                >
                  {ambition.description}
                </ThemedText>
              )}
            </div>
            <Box
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) auto',
                gap: '12px 16px',
                alignItems: 'center',
              }}
            >
              <div>
                {ambition.status && (
                  <ThemedText
                    textStyle={{
                      font: fonts.text,
                      size: '14px',
                      lineHeight: '28px',
                      color: grey(surface, 'body'),
                    }}
                    style={{
                      display: 'inline-block',
                      padding: '0 12px',
                      borderRadius: '999px',
                      background: surface.panel,
                    }}
                  >
                    {ambition.status}
                  </ThemedText>
                )}
              </div>
              <Percentage
                progress={ambition.progress}
                textStyle={{
                  font: fonts.text,
                  size: '32px',
                  lineHeight: '32px',
                  weight: 500,
                  letterSpacing: '-0.02em',
                  color: surface.text,
                }}
                signSize="14px"
                signColor={grey(surface, 'small')}
              />
              <Box style={{ gridColumn: '1 / -1' }}>
                <ProgressBar
                  progress={ambition.progress}
                  height="4px"
                  radius="2px"
                  track={grey(surface, 'line')}
                  fill={surface.accent}
                  marginTop="0"
                />
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
      {footnote && (
        <Footnote widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
          {footnote}
        </Footnote>
      )}
    </Panel>
  );
};

export default Calm;
