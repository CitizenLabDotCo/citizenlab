import React from 'react';

import styled from 'styled-components';

const StyledIframe = styled.iframe``;

type Props = {
  path: string;
  width: number;
  height: number;
  title: string;
  className?: string;
};

const WidgetPreview = ({ path, width, height, title, className }: Props) => (
  <StyledIframe
    className={className}
    title={title}
    frameBorder={0}
    scrolling="no"
    src={`/widgets${path}`}
    width={width}
    height={height}
  />
);

export default WidgetPreview;
