import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import IconButton from '../IconButton';
import Menu, { MenuItem, MenuTrigger } from '../Menu';

import Disclosure from '.';

describe('Disclosure', () => {
  it('puts its trigger inside a heading', () => {
    render(<Disclosure title="Dates">Body</Disclosure>);

    const heading = screen.getByRole('heading', { name: 'Dates' });

    expect(
      screen.getByRole('button', { name: 'Dates', expanded: false })
    ).toBeInTheDocument();
    expect(heading).toContainElement(screen.getByRole('button'));
  });
});

it('shows the tooltip on keyboard focus and still expands on enter', async () => {
  const user = userEvent.setup();

  render(
    <Disclosure title="Set area" tooltip="Choose where the project applies.">
      <p>Selected areas</p>
    </Disclosure>
  );

  await user.tab();
  const trigger = screen.getByRole('button', { name: 'Set area' });
  expect(trigger).toHaveFocus();
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Choose where the project applies.'
  );

  await user.keyboard('{Enter}');
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('Selected areas')).toBeVisible();
});

it('opens its menu from the header', async () => {
  const user = userEvent.setup();
  const onAction = jest.fn();

  render(
    <Disclosure
      header="menu"
      title="Sorting"
      menu={
        <Menu aria-label="Sorting" onAction={onAction}>
          <MenuItem id="trending">Trending</MenuItem>
          <MenuItem id="new">Most recent</MenuItem>
        </Menu>
      }
    />
  );

  await user.click(screen.getByRole('button', { name: 'Sorting' }));
  await user.click(screen.getByRole('menuitem', { name: 'Most recent' }));

  expect(onAction).toHaveBeenCalledWith('new');
});

it('keeps a button header with a disabled reason focusable and inert', async () => {
  const user = userEvent.setup();
  const onPress = jest.fn();

  render(
    <Disclosure
      header="button"
      title="Use a previous survey"
      actionIcon="chevron-right-16"
      disabledReason="Delete the questions to use a previous survey"
      onPress={onPress}
    />
  );

  await user.tab();
  const trigger = screen.getByRole('button', { name: 'Use a previous survey' });
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-disabled', 'true');
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Delete the questions to use a previous survey'
  );

  await user.keyboard('{Enter}');
  await user.click(trigger);
  expect(onPress).not.toHaveBeenCalled();
});

it('keeps its notice under the header while closed', () => {
  render(
    <Disclosure title="Auto-tag" notice={<p>14 ideas without tags</p>}>
      <p>Tag rows</p>
    </Disclosure>
  );

  expect(screen.getByText('14 ideas without tags')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Auto-tag' })).toHaveAttribute(
    'aria-expanded',
    'false'
  );
});

it("keeps a button card's summary whole when asked", () => {
  const { container } = render(
    <>
      <Disclosure
        header="button"
        title="Auto-tag"
        actionIcon="sparkle-16"
        summary="19 auto tags"
        wholeSummary
      />
      <Disclosure
        header="button"
        title="Attachments"
        actionIcon="plus-16"
        summary="2 files"
      />
    </>
  );

  const cards = container.querySelectorAll('[data-whole-summary]');
  expect(cards).toHaveLength(1);
  expect(cards[0]).toHaveTextContent('19 auto tags');
});

it('keeps its actions out of the toggle and marks a highlighted card', async () => {
  const user = userEvent.setup();
  const onAction = jest.fn();

  render(
    <Disclosure
      title="Go to Ending"
      leading={<span>1</span>}
      isHighlighted
      data-cy="rule"
      actions={
        <MenuTrigger>
          <IconButton icon="more-horizontal-16" aria-label="Rule actions" />
          <Menu aria-label="Rule actions" onAction={onAction}>
            <MenuItem id="delete">Delete</MenuItem>
          </Menu>
        </MenuTrigger>
      }
    >
      Fields
    </Disclosure>
  );

  const toggle = screen.getByRole('button', { name: '1 Go to Ending' });
  const actions = screen.getByRole('button', { name: 'Rule actions' });
  expect(toggle).not.toContainElement(actions);
  expect(document.querySelector('[data-cy="rule"]')).toHaveAttribute(
    'data-highlighted'
  );

  await user.click(actions);
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
  expect(onAction).toHaveBeenCalledWith('delete');
  expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await user.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

it('marks a danger button header and still runs its action', async () => {
  const user = userEvent.setup();
  const onPress = jest.fn();

  render(
    <Disclosure
      header="button"
      title="Delete survey results"
      actionIcon="trash-2-16"
      tone="danger"
      onPress={onPress}
      data-cy="delete-results"
    />
  );

  const trigger = screen.getByRole('button', { name: 'Delete survey results' });
  expect(trigger).toHaveAttribute('data-tone', 'danger');
  expect(trigger).toHaveAttribute('data-cy', 'delete-results');

  await user.click(trigger);
  expect(onPress).toHaveBeenCalledTimes(1);
});
