import React from 'react';

import { render } from 'utils/testUtils/rtl';

import Badge from '.';

describe('Badge', () => {
  it('draws the AI tone with the assistant star', () => {
    const { container } = render(
      <Badge use="note" tone="ai">
        Cycling
      </Badge>
    );

    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(container).toHaveTextContent('Cycling');
  });

  it('leaves the star out of a count and of the other tones', () => {
    const { container } = render(
      <>
        <Badge use="note" tone="ai" hasStar={false}>
          +2
        </Badge>
        <Badge use="note">Transport</Badge>
      </>
    );

    expect(container.querySelectorAll('svg')).toHaveLength(0);
  });
});
