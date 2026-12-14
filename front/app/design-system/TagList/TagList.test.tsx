import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { TagListBar, TagListRow } from '.';

describe('TagListBar', () => {
  it('selects every row from the select-all box', async () => {
    const user = userEvent.setup();
    const onSelectAll = jest.fn();
    render(
      <TagListBar
        isSelected={false}
        onSelectAll={onSelectAll}
        selectAllLabel="Select all tags"
      >
        24 tags
      </TagListBar>
    );

    await user.click(screen.getByRole('checkbox', { name: 'Select all tags' }));

    expect(onSelectAll).toHaveBeenCalledWith(true);
  });

  it('shows the box as indeterminate when some rows are selected', () => {
    render(
      <TagListBar
        isSelected={false}
        isIndeterminate
        onSelectAll={jest.fn()}
        selectAllLabel="Select all tags"
      >
        3 selected
      </TagListBar>
    );

    expect(
      screen.getByRole('checkbox', { name: 'Select all tags' })
    ).toBePartiallyChecked();
  });
});

describe('TagListRow', () => {
  it('toggles its nested rows', async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    const { rerender } = render(
      <TagListRow
        title="Mobility"
        expand={{
          isExpanded: false,
          onToggle,
          label: 'Show the subtags of Mobility',
          controls: 'mobility-subtags',
        }}
      />
    );

    const toggle = screen.getByRole('button', {
      name: 'Show the subtags of Mobility',
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'mobility-subtags');

    await user.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(
      <TagListRow
        title="Mobility"
        expand={{
          isExpanded: true,
          onToggle,
          label: 'Show the subtags of Mobility',
          controls: 'mobility-subtags',
        }}
      />
    );
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('has no box or toggle when nested', () => {
    render(<TagListRow title="Bike lanes" isNested />);

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
