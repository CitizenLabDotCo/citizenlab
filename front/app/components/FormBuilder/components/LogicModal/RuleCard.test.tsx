import React from 'react';

import Menu, { MenuItem } from 'design-system/Menu';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import RuleCard from './RuleCard';

describe('RuleCard', () => {
  it('opens its body from the header and its actions from the menu', async () => {
    const user = userEvent.setup();
    const onExpandedChange = jest.fn();
    const onAction = jest.fn();

    render(
      <RuleCard
        title="Go to Cycling"
        icon="arrow-right-16"
        rank={2}
        summary="If Do you cycle? is Yes"
        isExpanded={false}
        onExpandedChange={onExpandedChange}
        menu={
          <Menu aria-label="Rule actions" onAction={onAction}>
            <MenuItem id="delete">Delete</MenuItem>
          </Menu>
        }
        menuLabel="Rule actions"
      >
        Fields
      </RuleCard>
    );

    await user.click(screen.getByRole('button', { name: /Go to Cycling/ }));
    expect(onExpandedChange).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('button', { name: 'Rule actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(onAction).toHaveBeenCalledWith('delete');
  });
});
