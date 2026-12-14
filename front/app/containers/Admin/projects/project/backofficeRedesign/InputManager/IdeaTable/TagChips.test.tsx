import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import TagChips from './TagChips';

// JSDOM has no layout: each chip is 60 wide, "+N" 30, the cell 160.
const widthOf = (element: HTMLElement) =>
  element.textContent.startsWith('+') ? 30 : 60;

describe('TagChips', () => {
  let offsetWidth: jest.SpyInstance;
  let clientWidth: jest.SpyInstance;

  beforeEach(() => {
    offsetWidth = jest
      .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return widthOf(this);
      });
    clientWidth = jest
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(160);
  });

  afterEach(() => {
    offsetWidth.mockRestore();
    clientWidth.mockRestore();
  });

  it('shows the tags that fit whole and folds the rest into +N', () => {
    render(
      <TagChips
        label="Tags"
        labels={['Transport', 'Safety', 'Culture', 'Housing']}
      />
    );

    const cell = screen.getByRole('group', { name: 'Tags' });
    // 60 + 4 + 60 + 4 + 30 = 158 fits 160.
    expect(cell).toHaveTextContent(/^TransportSafety\+2/);
    expect(
      screen.getByRole('img', { name: 'Culture, Housing' })
    ).toBeInTheDocument();
  });

  it('shows a third tag when the cell is wide enough', () => {
    clientWidth.mockReturnValue(200);
    render(
      <TagChips label="Tags" labels={['Transport', 'Safety', 'Culture']} />
    );

    // 60 + 4 + 60 + 4 + 60 = 188 fits 200.
    expect(screen.getByRole('group', { name: 'Tags' })).toHaveTextContent(
      /^TransportSafetyCulture(?!\+)/
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows every tag when they all fit', () => {
    render(<TagChips label="Auto tags" labels={['Cycling']} tone="ai" />);

    const cell = screen.getByRole('group', { name: 'Auto tags' });
    expect(cell).toHaveTextContent(/^Cycling/);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('leaves the cell empty without tags', () => {
    render(<TagChips label="Tags" labels={[]} />);

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});
