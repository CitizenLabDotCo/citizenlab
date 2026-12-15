import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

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
