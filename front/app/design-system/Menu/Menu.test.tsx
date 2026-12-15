import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import Button from '../Button';
import NumberField from '../NumberField';

import Menu, { MenuItem, MenuTrigger, SubmenuDialog, SubmenuTrigger } from '.';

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

describe('Menu without items', () => {
  it('says why it is empty', async () => {
    const user = userEvent.setup();
    render(
      <MenuTrigger>
        <Button hasMenu>Auto tags</Button>
        <Menu aria-label="Auto tags" emptyState="No auto tags yet">
          {[]}
        </Menu>
      </MenuTrigger>
    );

    await user.click(screen.getByRole('button', { name: 'Auto tags' }));
    expect(screen.getByText('No auto tags yet')).toBeInTheDocument();
  });
});

describe('Menu with a search field', () => {
  it('narrows the items to the typed text', async () => {
    const user = userEvent.setup();
    render(
      <MenuTrigger>
        <Button hasMenu>Tags</Button>
        <Menu
          aria-label="Tags"
          search={{ label: 'Filter options', placeholder: 'Filter…' }}
        >
          <MenuItem id="cycling">Cycling</MenuItem>
          <MenuItem id="housing">Housing</MenuItem>
        </Menu>
      </MenuTrigger>
    );

    await user.click(screen.getByRole('button', { name: 'Tags' }));
    await user.type(
      screen.getByRole('searchbox', { name: 'Filter options' }),
      'hous'
    );

    expect(
      screen.getByRole('menuitem', { name: 'Housing' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Cycling' })
    ).not.toBeInTheDocument();
  });
});

describe('SubmenuDialog', () => {
  it('opens its fields beside the item, and keeps the menu open while typing', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <MenuTrigger>
        <Button hasMenu>Filter</Button>
        <Menu aria-label="Filter">
          <SubmenuTrigger>
            <MenuItem id="reactions">Number of reactions</MenuItem>
            <SubmenuDialog aria-label="Number of reactions">
              <NumberField label="Number" hideStepButtons onChange={onChange} />
            </SubmenuDialog>
          </SubmenuTrigger>
        </Menu>
      </MenuTrigger>
    );

    await user.click(screen.getByRole('button', { name: 'Filter' }));
    const item = screen.getByRole('menuitem', { name: 'Number of reactions' });
    expect(item).toHaveAttribute('aria-haspopup');

    await user.click(item);
    await user.type(screen.getByRole('textbox', { name: 'Number' }), '4');
    await user.keyboard('{Enter}');

    expect(onChange).toHaveBeenCalledWith(4);
    expect(
      screen.getByRole('dialog', { name: 'Number of reactions' })
    ).toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Filter' })).toBeInTheDocument();
  });
});
