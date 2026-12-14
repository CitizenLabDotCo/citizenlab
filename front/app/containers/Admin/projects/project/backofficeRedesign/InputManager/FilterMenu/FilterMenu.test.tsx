import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { FilterCategory } from './useFilterCategories';

import FilterMenu from '.';

jest.mock('../useInputTermLabels', () => () => ({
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
});
