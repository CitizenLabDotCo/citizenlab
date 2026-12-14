import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import AnswerText from './AnswerText';

jest.mock('./useCitedInputTitle', () => jest.fn(() => 'Benches by the river'));

const a = '0b5e6a52-1c2d-4e3f-8a9b-0c1d2e3f4a5b';
const b = '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a';

const citations = {
  citedIds: [a, b],
  quotes: {},
  deletedIds: [],
  deletedReason: 'This idea was deleted',
  noun: 'idea',
  openInputId: undefined,
  onOpenCitation: jest.fn(),
};

describe('AnswerText', () => {
  it('keeps the bullets of a list, with their citations', () => {
    render(
      <AnswerText
        answer={`Two themes:\n- **Station Street**: speed [${a}]\n- Parks [${b}]`}
        citations={citations}
      />
    );

    expect(screen.getByText('Two themes:')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Station Street: speed 1');
    expect(screen.getByText('Station Street').tagName).toBe('STRONG');
    expect(items[1]).toHaveTextContent('Parks 2');

    fireEvent.click(
      screen.getByRole('button', { name: 'Open the idea behind this (2)' })
    );
    expect(citations.onOpenCitation).toHaveBeenCalledWith(b);
  });

  it('numbers an ordered list from its first number', () => {
    render(
      <AnswerText answer={'2. Benches\n3. Trees'} citations={citations} />
    );

    expect(screen.getByRole('list')).toHaveAttribute('start', '2');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows each paragraph on its own', () => {
    const { container } = render(
      <AnswerText answer={'Benches.\n\nTrees.'} citations={citations} />
    );

    expect(container.querySelectorAll('p')).toHaveLength(2);
  });

  it('keeps stressed words strong around the citation they hold', () => {
    const { container } = render(
      <AnswerText
        answer={`**Benches by the river [${a}]** are wanted`}
        citations={citations}
      />
    );

    expect(container).not.toHaveTextContent('**');
    const strong = container.querySelector('strong');
    expect(strong).toHaveTextContent('Benches by the river 1');
    expect(
      strong?.querySelector('[aria-label="Open the idea behind this (1)"]')
    ).toBeInTheDocument();
  });
});
