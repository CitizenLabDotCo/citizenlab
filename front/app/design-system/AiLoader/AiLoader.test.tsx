import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import AiLoader from '.';

describe('AiLoader', () => {
  it('announces the step the assistant is running', () => {
    render(<AiLoader label="Answering from 12 ideas…" />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Answering from 12 ideas…'
    );
  });

  it('is decorative without a step', () => {
    render(<AiLoader size={28} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
