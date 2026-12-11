import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import Eyebrow from './Eyebrow';
import Heading from './Heading';
import Intro from './Intro';
import { sizeOf } from './size';
import { ViewBase } from './view';

// On a wide Civic widget the eyebrow takes the first three of twelve columns and the
// heading the rest.
const CivicColumns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
  column-gap: 24px;
  align-items: start;
`;

type Props = ViewBase & {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  intro?: string;
};

// A wide Calm header with an intro puts the heading left and the intro right, bottom-aligned.
const CalmIntroColumns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  column-gap: 12px;
  align-items: end;
`;

// The eyebrow, heading and intro at the top of a themed widget, as each theme lays them out.
const Header = ({ eyebrow, title, titleHighlight, intro, ...view }: Props) => {
  const { widgetTheme, surface, fonts, width } = view;
  if (!eyebrow && !title && !titleHighlight && !intro) return null;
  const desktop = sizeOf(width) === 'desktop';

  const eyebrowPart = eyebrow && (
    <Eyebrow widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
      {eyebrow}
    </Eyebrow>
  );
  const heading = (
    <Heading
      widgetTheme={widgetTheme}
      surface={surface}
      fonts={fonts}
      width={width}
      title={title}
      titleHighlight={titleHighlight}
    />
  );

  const hasHeading = !!(title || titleHighlight);
  const introGap = { friendly: '28px', calm: '20px', civic: '28px' }[
    widgetTheme
  ];

  // On a wide Civic widget the intro lines up with the heading, past the eyebrow's column.
  if (widgetTheme === 'civic' && desktop && eyebrowPart) {
    return (
      <CivicColumns>
        {eyebrowPart}
        <div>
          {heading}
          {intro && (
            <Intro
              surface={surface}
              fonts={fonts}
              marginTop={hasHeading ? introGap : '0'}
            >
              {intro}
            </Intro>
          )}
        </div>
      </CivicColumns>
    );
  }

  const eyebrowGap = { friendly: '32px', calm: '16px', civic: '24px' }[
    widgetTheme
  ];
  if (widgetTheme === 'calm' && desktop && intro) {
    return (
      <Box>
        {eyebrowPart && <Box mb={eyebrowGap}>{eyebrowPart}</Box>}
        <CalmIntroColumns>
          <div>{heading}</div>
          <Box pl="20px" mb="4px">
            <Intro surface={surface} fonts={fonts} marginTop="0">
              {intro}
            </Intro>
          </Box>
        </CalmIntroColumns>
      </Box>
    );
  }

  return (
    <Box>
      {eyebrowPart && <Box mb={eyebrowGap}>{eyebrowPart}</Box>}
      {heading}
      {intro && (
        <Intro
          surface={surface}
          fonts={fonts}
          marginTop={hasHeading ? introGap : '0'}
        >
          {intro}
        </Intro>
      )}
    </Box>
  );
};

export default Header;
