import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { ListBoxOption } from '../../ListBox';

import MultiSelect from '.';

describe('MultiSelect', () => {
  it('adds a ticked option to the values', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <MultiSelect aria-label="Answers" value={['yes']} onChange={onChange}>
        <ListBoxOption id="yes">Yes</ListBoxOption>
        <ListBoxOption id="no">No</ListBoxOption>
      </MultiSelect>
    );

    await user.click(screen.getByRole('button'));
    await user.click(screen.getByRole('option', { name: 'No' }));

    expect(onChange).toHaveBeenCalledWith(['yes', 'no']);
  });
});
