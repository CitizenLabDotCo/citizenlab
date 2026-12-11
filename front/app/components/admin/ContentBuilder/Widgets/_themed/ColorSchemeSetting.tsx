import React from 'react';

import {
  Box,
  colors,
  invisibleA11yText,
  stylingConsts,
  Text,
} from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';
import { focusRing } from 'global-styles';
import styled from 'styled-components';

import useWidgetTheme from 'hooks/useWidgetTheme';

import { useIntl } from 'utils/cl-intl';

import {
  COLOR_SCHEMES,
  ColorScheme,
  getSurface,
  toColorScheme,
} from './colorSchemes';
import messages from './messages';
import { useWidgetPalette } from './palette';

const Fieldset = styled.fieldset`
  margin: 0;
  padding: 0;
  border: none;
`;

const Legend = styled.legend`
  padding: 0;
  margin-bottom: 8px;
  color: ${colors.textSecondary};
`;

// The outlines are drawn up to 4px outside each preview, and the settings panel scrolls, so
// it would clip them at its edges.
const Swatches = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 4px;
`;

const Input = styled.input`
  ${invisibleA11yText()}
`;

const Preview = styled.span<{ selected: boolean }>`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 48px;
  padding: 6px;
  border-radius: ${stylingConsts.borderRadius};
  outline: 2px solid
    ${({ selected }) => (selected ? colors.primary : colors.divider)};
  outline-offset: ${({ selected }) => (selected ? '2px' : '0')};

  ${Input}:focus-visible + & {
    ${focusRing}
  }
`;

const NAMES: Record<ColorScheme, typeof messages.light> = {
  light: messages.light,
  soft: messages.soft,
  dark: messages.dark,
  accent: messages.accent,
};

// The Color setting every themed widget with a panel shares: four small previews in the
// platform's colours and theme. Writes `colorScheme` on the selected node.
const ColorSchemeSetting = () => {
  const { formatMessage } = useIntl();
  const widgetTheme = useWidgetTheme();
  const palette = useWidgetPalette();
  // craft stores props as untyped JSON; toColorScheme falls back to the theme's default.
  const {
    actions: { setProp },
    id,
    stored,
  } = useNode((node) => ({ stored: node.data.props.colorScheme }));

  if (!palette) return null;

  const current = toColorScheme(stored, widgetTheme);

  return (
    <Fieldset>
      <Legend>{formatMessage(messages.color)}</Legend>
      <Swatches>
        {COLOR_SCHEMES.map((scheme) => {
          const surface = getSurface(palette, widgetTheme, scheme);
          const inputId = `color-scheme-${id}-${scheme}`;
          return (
            <label key={scheme} htmlFor={inputId}>
              <Input
                type="radio"
                id={inputId}
                name={`color-scheme-${id}`}
                value={scheme}
                checked={current === scheme}
                onChange={() =>
                  setProp((props: { colorScheme?: ColorScheme }) => {
                    props.colorScheme = scheme;
                  })
                }
              />
              <Preview
                selected={current === scheme}
                style={{ background: surface.panel, color: surface.text }}
                aria-hidden
              >
                <Text as="span" m="0" fontSize="s" color="inherit">
                  Aa
                </Text>
                <Box
                  width="20px"
                  height="20px"
                  borderRadius={stylingConsts.borderRadius}
                  style={{ background: surface.card }}
                />
              </Preview>
              <Text as="span" display="block" mt="6px" mb="0" fontSize="s">
                {formatMessage(NAMES[scheme])}
              </Text>
            </label>
          );
        })}
      </Swatches>
      <Text mt="8px" mb="0" fontSize="s" color="textSecondary">
        {formatMessage(messages.colorHint)}
      </Text>
    </Fieldset>
  );
};

export default ColorSchemeSetting;
