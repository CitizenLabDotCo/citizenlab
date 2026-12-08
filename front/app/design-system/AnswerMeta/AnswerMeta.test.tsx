import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import AnswerMeta from '.';

it('says what was read and when, with the full date on focus', async () => {
  const user = userEvent.setup();
  render(
    <AnswerMeta
      read="Read all 12 ideas"
      readTooltip="AI reads up to 500 ideas per answer."
      time="Just now"
      timeTooltip="7 Dec 2026, 14:32"
    >
      <button>Copy</button>
    </AnswerMeta>
  );

  expect(screen.getByText('Read all 12 ideas')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();

  await user.tab();
  await user.tab();
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    '7 Dec 2026, 14:32'
  );
});
