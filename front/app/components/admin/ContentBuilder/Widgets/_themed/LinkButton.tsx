import React, { CSSProperties } from 'react';

import { Icon } from '@citizenlab/cl2-component-library';
import styled, { css } from 'styled-components';

import Link, { typedStyled } from 'utils/cl-router/Link';

import { LinkTarget } from './link';
import { ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface' | 'fonts'> & {
  label: string;
  target: LinkTarget;
};

// The colours come in as custom properties, so one rule serves both kinds of link.
const shape = css`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  text-decoration: none;
  background: var(--themed-button-background);
  color: var(--themed-button-label);

  &:hover,
  &:focus-visible {
    color: var(--themed-button-label);
    text-decoration: none;
  }

  /* Not on focus, which the outline already shows: a darker background can take a dark
     label below the minimum contrast. */
  &:hover {
    background: var(--themed-button-hover);
  }

  svg {
    fill: currentColor;
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: background-color 0.25s;

    svg {
      transition: transform 0.25s;
    }
  }

  &:hover svg {
    transform: translateX(3px);
  }
`;

const ExternalLink = styled.a`
  ${shape}
`;

const InternalLink = typedStyled(Link)`
  ${shape}
`;

// The design's button in each theme: a pill with an arrow in Friendly, a rounded block in
// Calm, a square-cornered one in Civic.
const LinkButton = ({ widgetTheme, surface, fonts, label, target }: Props) => {
  // Custom properties are not in CSSProperties' keys.
  const style: CSSProperties & Record<`--${string}`, string> = {
    '--themed-button-background': surface.button.background,
    '--themed-button-label': surface.button.label,
    '--themed-button-hover': surface.button.hover,
    fontFamily: fonts.text,
    fontWeight: 500,
    fontSize: '16px',
    letterSpacing: widgetTheme === 'friendly' ? '-0.01em' : undefined,
    ...{
      friendly: {
        minHeight: '44px',
        padding: '12px 22px',
        borderRadius: '999px',
        lineHeight: '20px',
      },
      calm: {
        minHeight: '44px',
        padding: '10px 16px 10px 20px',
        borderRadius: '8px',
        lineHeight: '24px',
      },
      civic: {
        minHeight: '44px',
        padding: '12px 20px',
        borderRadius: '4px',
        lineHeight: '20px',
      },
    }[widgetTheme],
  };

  const content = (
    <>
      {label}
      {widgetTheme === 'friendly' && (
        <Icon name="arrow-right" width="16px" height="16px" aria-hidden />
      )}
    </>
  );

  if (target.internal) {
    return (
      <InternalLink to={target.path as never} style={style}>
        {content}
      </InternalLink>
    );
  }
  const web = !target.url.toLowerCase().startsWith('mailto:');
  return (
    <ExternalLink
      href={target.url}
      style={style}
      target={web ? '_blank' : undefined}
      rel={web ? 'noopener noreferrer' : undefined}
    >
      {content}
    </ExternalLink>
  );
};

export default LinkButton;
