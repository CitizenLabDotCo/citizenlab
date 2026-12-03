import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ContributionProposal from './ContributionProposal';

const contribution = {
  title: 'Shade sails',
  text: 'Add shade to the playground.',
  author_label: 'Anna',
};

const renderProposal = (
  props: Partial<React.ComponentProps<typeof ContributionProposal>> = {}
) => {
  const onDecide = jest.fn();
  const onEmphasise = jest.fn();
  const view = render(
    <ContributionProposal
      index={1}
      contribution={contribution}
      state="open"
      isSurvey={false}
      isSaving={false}
      onDecide={onDecide}
      onEmphasise={onEmphasise}
      {...props}
    />
  );
  return { ...view, onDecide, onEmphasise };
};

describe('ContributionProposal', () => {
  it('adds the idea as the manager edited it', async () => {
    const { onDecide } = renderProposal();

    const title = screen.getByRole('textbox', { name: 'Title' });
    await userEvent.clear(title);
    await userEvent.type(title, 'Shade on the playground');
    await userEvent.click(screen.getByRole('button', { name: 'Add idea' }));

    expect(onDecide).toHaveBeenCalledWith({
      index: 1,
      decision: 'add',
      title: 'Shade on the playground',
      text: 'Add shade to the playground.',
    });
  });

  it('discards it', async () => {
    const { onDecide } = renderProposal();

    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));

    expect(onDecide).toHaveBeenCalledWith({ index: 1, decision: 'discard' });
  });

  it('cannot be added without text', async () => {
    const { onDecide } = renderProposal();

    await userEvent.clear(screen.getByRole('textbox', { name: 'Description' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add idea' }));

    expect(onDecide).not.toHaveBeenCalled();
  });

  it('answers the open question only in a survey', () => {
    renderProposal({ isSurvey: true });

    expect(screen.queryByRole('textbox', { name: 'Title' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Answer' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add response' })
    ).toBeInTheDocument();
  });

  it('shows what was decided, without actions', () => {
    renderProposal({ state: 'added' });

    expect(screen.getByText('Added to the list')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('points at its passages while hovered or focused', async () => {
    const { onEmphasise } = renderProposal();
    const title = screen.getByRole('textbox', { name: 'Title' });

    await userEvent.hover(title);
    expect(onEmphasise).toHaveBeenLastCalledWith(1);

    await userEvent.unhover(title);
    expect(onEmphasise).toHaveBeenLastCalledWith(undefined);

    await userEvent.click(title);
    expect(onEmphasise).toHaveBeenLastCalledWith(1);
  });
});
