import React from 'react';

import { render, screen, userEvent, within } from 'utils/testUtils/rtl';

import Button from '../Button';

import Menu, { MenuItem, MenuSection, MenuTrigger } from '.';

describe('MenuItem with a disabled reason', () => {
  it('ignores its action and keeps the menu open', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();
    render(
      <MenuTrigger>
        <Button hasMenu>Actions</Button>
        <Menu aria-label="Actions" onAction={onAction}>
          <MenuItem id="preview">Preview</MenuItem>
          <MenuItem id="download" disabledReason="Nobody signed up yet">
            Download
          </MenuItem>
        </Menu>
      </MenuTrigger>
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const item = screen.getByRole('menuitem', { name: 'Download' });
    await user.click(item);

    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });
});

describe('MenuSection', () => {
  it('groups its items under a heading', async () => {
    const user = userEvent.setup();
    render(
      <MenuTrigger>
        <Button hasMenu>Export</Button>
        <Menu aria-label="Export">
          <MenuSection title="Results summary">
            <MenuItem id="pdf">Results summary (PDF)</MenuItem>
          </MenuSection>
          <MenuSection title="Individual responses">
            <MenuItem id="xlsx">All responses (Excel)</MenuItem>
          </MenuSection>
        </Menu>
      </MenuTrigger>
    );

    await user.click(screen.getByRole('button', { name: 'Export' }));

    const group = screen.getByRole('group', { name: 'Individual responses' });
    expect(
      within(group).getByRole('menuitem', { name: 'All responses (Excel)' })
    ).toBeInTheDocument();
    expect(
      within(group).queryByRole('menuitem', { name: 'Results summary (PDF)' })
    ).not.toBeInTheDocument();
  });
});
