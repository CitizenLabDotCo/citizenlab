import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { findPassage } from './SourcePassage';

import SourceViewer, { SourcePassage, SourceProperties } from '.';

describe('SourceViewer', () => {
  it('goes back to the answer, steps between sources and opens the source where it is managed', async () => {
    const onBack = jest.fn();
    const onNext = jest.fn();
    const onManage = jest.fn();
    render(
      <SourceViewer
        placement="panel"
        backLabel="Back to answer"
        onBack={onBack}
        position="Idea 1 of 3"
        previousLabel="Previous source"
        nextLabel="Next source"
        onNext={onNext}
        action={{ label: 'Manage this idea', onPress: onManage }}
      >
        <p>An idea</p>
      </SourceViewer>
    );

    expect(screen.getByRole('region', { name: 'Idea 1 of 3' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Previous source' })
    ).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next source' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Back to answer' })
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Manage this idea' })
    );
    expect(onNext).toHaveBeenCalled();
    expect(onBack).toHaveBeenCalled();
    expect(onManage).toHaveBeenCalled();
  });

  it('closes beside the chat', async () => {
    const onClose = jest.fn();
    render(
      <SourceViewer
        placement="beside"
        closeLabel="Close"
        onClose={onClose}
        position="Idea 2 of 3"
        previousLabel="Previous source"
        nextLabel="Next source"
        action={{ label: 'Manage this idea', onPress: jest.fn() }}
      >
        <p>An idea</p>
      </SourceViewer>
    );

    expect(
      screen.queryByRole('button', { name: 'Back to answer' })
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('SourcePassage', () => {
  it('marks the quoted words, ignoring case and runs of spaces', () => {
    const { container } = render(
      <SourcePassage
        text={'Cars come round the Corner\n  far too fast.'}
        passage="corner far too"
      />
    );

    expect(container.querySelector('mark')?.textContent).toBe(
      'Corner\n  far too'
    );
  });

  it('shows the text unmarked when the words are not in it', () => {
    const { container } = render(
      <SourcePassage text="Plant more trees." passage="benches" />
    );

    expect(container.querySelector('mark')).toBeNull();
  });

  it('finds where the passage starts and ends in the original text', () => {
    expect(findPassage('A  b  C d', 'b c')).toEqual({ start: 3, end: 7 });
    expect(findPassage('A b', '  ')).toBeUndefined();
  });
});

describe('SourceProperties', () => {
  it('leaves out properties without a value', () => {
    render(
      <SourceProperties
        items={[
          { label: 'Status', value: 'Proposed' },
          { label: 'Assignee', value: null },
        ]}
      />
    );

    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.queryByText('Assignee')).not.toBeInTheDocument();
  });

  it('shows the empty label of a property that has one', () => {
    render(
      <SourceProperties
        items={[
          { label: 'Auto tags', value: null, emptyLabel: 'No auto tags' },
        ]}
      />
    );

    expect(screen.getByText('Auto tags')).toBeInTheDocument();
    expect(screen.getByText('No auto tags')).toBeInTheDocument();
  });
});
