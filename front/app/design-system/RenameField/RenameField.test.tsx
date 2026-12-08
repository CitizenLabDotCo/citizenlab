import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import RenameField from '.';

const setup = () => {
  const onSave = jest.fn();
  const onCancel = jest.fn();
  render(
    <RenameField
      aria-label="Chat name"
      defaultValue="Trees"
      onSave={onSave}
      onCancel={onCancel}
    />
  );
  return {
    field: screen.getByRole('textbox', { name: 'Chat name' }),
    onSave,
    onCancel,
  };
};

describe('RenameField', () => {
  it('opens with the name selected, and saves on Enter', async () => {
    const { field, onSave } = setup();
    expect(field).toHaveFocus();

    await userEvent.keyboard('Benches{Enter}');
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith('Benches');
  });

  it('saves when the field is left', async () => {
    const { onSave } = setup();

    await userEvent.keyboard('Benches');
    await userEvent.tab();
    expect(onSave).toHaveBeenCalledWith('Benches');
  });

  it('cancels on Esc, and keeps the old name when emptied', async () => {
    const first = setup();
    await userEvent.keyboard('Benches{Escape}');
    expect(first.onSave).not.toHaveBeenCalled();
    expect(first.onCancel).toHaveBeenCalledTimes(1);
  });

  it('keeps the old name when the field is emptied', async () => {
    const { field, onSave, onCancel } = setup();
    await userEvent.clear(field);
    await userEvent.keyboard('{Enter}');
    expect(onSave).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
});
