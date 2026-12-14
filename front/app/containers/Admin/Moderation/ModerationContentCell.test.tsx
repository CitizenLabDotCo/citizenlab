import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import ModerationContentCell from './ModerationContentCell';

describe('ModerationContentCell', () => {
  it('renders the title when the body is null', () => {
    render(
      <ModerationContentCell
        contentTitle={{ en: 'A statement without a body' }}
        contentBody={null}
      />
    );

    expect(screen.getByText('A statement without a body')).toBeInTheDocument();
  });

  it('renders without a title and a body', () => {
    const { container } = render(
      <ModerationContentCell contentTitle={null} contentBody={null} />
    );

    expect(container).toBeInTheDocument();
  });

  it('still renders the title and body when both are present', () => {
    render(
      <ModerationContentCell
        contentTitle={{ en: 'A title' }}
        contentBody={{ en: '<p>A body</p>' }}
      />
    );

    expect(screen.getByText('A title')).toBeInTheDocument();
    expect(screen.getByText('A body')).toBeInTheDocument();
  });
});
