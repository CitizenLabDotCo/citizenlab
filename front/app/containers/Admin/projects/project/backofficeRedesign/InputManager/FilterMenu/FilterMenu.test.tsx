import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import BirthyearFilterForm from './BirthyearFilterForm';
import CountFilterForm from './CountFilterForm';
import { FilterCategory } from './useFilterCategories';

import FilterMenu from '.';

jest.mock('../useInputTermLabels', () => () => ({
  inputTerm: 'idea',
  termCount: (count: number) => `${count} ideas`,
}));

const category = (
  overrides: Partial<FilterCategory> & Pick<FilterCategory, 'key' | 'label'>
): FilterCategory => ({
  icon: 'tag-16',
  options: [],
  selected: [],
  multiple: true,
  isActive: false,
  toggle: jest.fn(),
  clear: jest.fn(),
  ...overrides,
});

const status = category({ key: 'status', label: 'Status' });
const tags = category({
  key: 'tags',
  label: 'Tags',
  options: [{ value: 'transport', label: 'Transport', count: 4 }],
});
const autoTags = category({
  key: 'autoTags',
  label: 'Auto tags',
  icon: 'sparkle-16',
  options: [{ value: 'cycling', label: 'Cycling', count: 3 }],
});

const openFilter = async (categories: FilterCategory[]) => {
  const user = userEvent.setup();
  render(<FilterMenu categories={categories} />);
  await user.click(screen.getByRole('button', { name: 'Filter' }));
  return user;
};

describe('FilterMenu', () => {
  it('words the counts as asked, e.g. in responses on a survey', async () => {
    const user = userEvent.setup();
    const source = category({
      key: 'channel',
      label: 'Source',
      options: [{ value: 'paper', label: 'Paper form', count: 2 }],
    });
    render(
      <FilterMenu
        categories={[source]}
        formatCount={(count) => `${count} responses`}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await user.click(screen.getByRole('menuitem', { name: 'Source' }));

    expect(screen.getByText('2 responses')).toBeInTheDocument();
    expect(screen.queryByText('2 ideas')).not.toBeInTheDocument();
  });

  it('lists the tags and the auto tags under one Tags entry', async () => {
    const user = await openFilter([status, tags, autoTags]);

    const topLevel = screen
      .getAllByRole('menuitem')
      .map((item) => item.textContent);
    expect(topLevel).toEqual(['Status', 'Tags']);

    await user.click(screen.getByRole('menuitem', { name: 'Tags' }));
    expect(screen.getAllByRole('menuitem', { name: 'Tags' })).toHaveLength(2);
    await user.click(screen.getByRole('menuitem', { name: 'Auto tags' }));
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Cycling/ }));

    expect(autoTags.toggle).toHaveBeenCalledWith('cycling');
  });

  it('greys the auto tags out, without options, before any run', async () => {
    const user = await openFilter([
      status,
      tags,
      {
        ...autoTags,
        options: [],
        disabledReason: 'Run Auto-tag in the side panel to filter by auto tags',
      },
    ]);

    await user.click(screen.getByRole('menuitem', { name: 'Tags' }));
    const item = screen.getByRole('menuitem', { name: 'Auto tags' });

    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).not.toHaveAttribute('aria-haspopup');
  });

  it('opens the fields of a number filter beside its item', async () => {
    const onChange = jest.fn();
    const user = await openFilter([
      status,
      category({
        key: 'reactions',
        label: 'Number of reactions',
        icon: 'thumbs-up-16',
        isSecondary: true,
        content: <CountFilterForm filter={undefined} onChange={onChange} />,
      }),
    ]);

    await user.click(
      screen.getByRole('menuitem', { name: 'Number of reactions' })
    );
    const dialog = screen.getByRole('dialog', { name: 'Number of reactions' });
    expect(dialog).toHaveTextContent('Show ideas');

    await user.type(screen.getByRole('textbox', { name: 'Number' }), '5');
    await user.keyboard('{Enter}');

    expect(onChange).toHaveBeenLastCalledWith({
      comparison: 'above',
      count: 5,
    });
  });

  it('switches a number filter to "Below" without closing the menu', async () => {
    const onChange = jest.fn();
    const user = await openFilter([
      category({
        key: 'comments',
        label: 'Number of comments',
        isSecondary: true,
        content: (
          <CountFilterForm
            filter={{ comparison: 'above', count: 4 }}
            onChange={onChange}
          />
        ),
      }),
    ]);

    await user.click(
      screen.getByRole('menuitem', { name: 'Number of comments' })
    );
    await user.click(screen.getByRole('button', { name: /Show ideas/ }));
    await user.click(screen.getByRole('option', { name: 'Below' }));

    expect(onChange).toHaveBeenLastCalledWith({
      comparison: 'below',
      count: 4,
    });
    expect(
      screen.getByRole('dialog', { name: 'Number of comments' })
    ).toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Filter' })).toBeInTheDocument();
  });
});

describe('BirthyearFilterForm', () => {
  it('picks a range in the menu, which stays open', async () => {
    const onChange = jest.fn();
    const user = await openFilter([
      category({
        key: 'birthyear',
        label: 'Year of birth',
        icon: 'user-16',
        isSecondary: true,
        content: <BirthyearFilterForm range={undefined} onChange={onChange} />,
      }),
    ]);

    await user.click(screen.getByRole('menuitem', { name: 'Year of birth' }));
    await user.click(screen.getByRole('button', { name: /From/ }));
    await user.click(screen.getByRole('option', { name: '1960' }));

    expect(onChange).toHaveBeenLastCalledWith({ from: 1960, to: undefined });
    expect(
      screen.getByRole('dialog', { name: 'Year of birth' })
    ).toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Filter' })).toBeInTheDocument();
  });

  it('never lets the range end before it starts', async () => {
    const user = userEvent.setup();
    render(
      <BirthyearFilterForm
        range={{ from: 1960, to: 1980 }}
        onChange={jest.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /To/ }));
    const years = screen
      .getAllByRole('option')
      .map((option) => option.textContent);

    expect(years[0]).toBe('Any');
    expect(years).toContain('1960');
    expect(years).not.toContain('1959');
  });

  it('clears the filter when both bounds are Any', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<BirthyearFilterForm range={{ from: 1960 }} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /From/ }));
    await user.click(screen.getByRole('option', { name: 'Any' }));

    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});

describe('CountFilterForm', () => {
  it('keeps "Below" at 1 or more, and clears the filter when emptied', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <CountFilterForm
        filter={{ comparison: 'below', count: 3 }}
        onChange={onChange}
      />
    );

    const number = screen.getByRole('textbox', { name: 'Number' });
    expect(number).toHaveValue('3');

    await user.clear(number);
    await user.type(number, '0');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({
      comparison: 'below',
      count: 1,
    });

    await user.clear(number);
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
