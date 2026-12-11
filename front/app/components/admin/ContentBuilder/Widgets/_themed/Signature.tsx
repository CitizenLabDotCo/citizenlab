import React from 'react';

import { ThemedText } from './ThemedText';
import { grey, ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface' | 'fonts'> & {
  name?: string;
  role?: string;
  marginTop?: string;
};

// Who wrote or said it: the name, and the role under it.
const Signature = ({
  widgetTheme,
  surface,
  fonts,
  name,
  role,
  marginTop,
}: Props) => {
  if (!name && !role) return null;

  return (
    <ThemedText
      textStyle={{
        font: fonts.text,
        size: '16px',
        lineHeight: widgetTheme === 'calm' ? '24px' : '20px',
        weight: 500,
        color: surface.text,
      }}
      style={{ marginTop }}
    >
      {name}
      {role && (
        <span
          style={{
            display: 'block',
            marginTop: '4px',
            fontWeight: 400,
            fontSize: { friendly: '15px', calm: '14px', civic: '16px' }[
              widgetTheme
            ],
            lineHeight: '20px',
            color: grey(surface, 'small'),
          }}
        >
          {role}
        </span>
      )}
    </ThemedText>
  );
};

export default Signature;
