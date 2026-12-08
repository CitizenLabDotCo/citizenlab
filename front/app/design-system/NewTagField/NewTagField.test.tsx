import React, { useState } from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import NewTagField from '.';

const Field = ({ onAdd, error }: { onAdd: () => void; error?: string }) => {
  const [value, setValue] = useState('');
  return (
    <NewTagField
      label="Add tag"
      value={value}
      onChange={setValue}
      onAdd={onAdd}
      errorMessage={error}
    />
  );
};

describe('NewTagField', () => {
  it('adds a name with Enter', async () => {
    const onAdd = jest.fn();
    render(<Field onAdd={onAdd} />);

    await userEvent.type(screen.getByRole('textbox'), 'Parks{Enter}');
    expect(onAdd).toHaveBeenCalled();
  });

  it('shows why a name cannot be added', () => {
    render(
      <Field onAdd={() => {}} error="A tag with this name already exists" />
    );

    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText('A tag with this name already exists')
    ).toBeInTheDocument();
  });
});
