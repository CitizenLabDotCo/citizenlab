import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import Eyebrow from './Eyebrow';
import Heading from './Heading';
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
};

// The eyebrow and heading at the top of a themed widget, as each theme lays them out.
const Header = ({ eyebrow, title, titleHighlight, ...view }: Props) => {
  const { widgetTheme, surface, fonts, width } = view;
  if (!eyebrow && !title && !titleHighlight) return null;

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

  if (widgetTheme === 'civic' && sizeOf(width) === 'desktop' && eyebrowPart) {
    return (
      <CivicColumns>
        {eyebrowPart}
        {heading}
      </CivicColumns>
    );
  }

  const eyebrowGap = { friendly: '32px', calm: '16px', civic: '24px' }[
    widgetTheme
  ];
  return (
    <Box>
      {eyebrowPart && <Box mb={eyebrowGap}>{eyebrowPart}</Box>}
      {heading}
    </Box>
  );
};

export default Header;
