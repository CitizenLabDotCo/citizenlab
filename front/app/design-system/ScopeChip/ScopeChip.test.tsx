import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import Menu, { MenuItem, MenuTrigger } from '../Menu';

import ScopeChip from '.';

describe('ScopeChip', () => {
  it('shows the scope and opens its menu', async () => {
    render(
      <MenuTrigger>
        <ScopeChip value="18 of 124 ideas" phase="Collect ideas" />
        <Menu aria-label="Change what AI reads">
          <MenuItem id="all">All ideas</MenuItem>
        </Menu>
      </MenuTrigger>
    );

    const chip = screen.getByRole('button', {
      name: '18 of 124 ideas · Collect ideas',
    });
    await userEvent.click(chip);

    expect(chip).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('menuitem', { name: 'All ideas' })
    ).toBeInTheDocument();
  });
});
