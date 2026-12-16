import React from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { useForm, FormProvider } from 'react-hook-form';
import { array, object } from 'yup';

import { render, screen, fireEvent, waitFor } from 'utils/testUtils/rtl';

import CheckboxMultiSelect from '.';

const onSubmit = jest.fn();

const Form = ({
  disabled,
  maxSelections,
}: {
  disabled?: boolean;
  maxSelections?: number;
}) => {
  const methods = useForm({ defaultValues: { multiSelect: ['1'] } });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit((formData) => onSubmit(formData))}>
        <CheckboxMultiSelect
          name="multiSelect"
          title="multiSelect"
          options={[
            { label: 'Option 1', value: '1' },
            { label: 'Option 2', value: '2' },
            { label: 'Option 3', value: '3' },
          ]}
          disabled={disabled}
          maxSelections={maxSelections}
        />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  );
};

// An admin can lower the maximum after answers were saved, which locks the
// options the respondent didn't pick.
const OverLimitForm = () => {
  const methods = useForm({
    defaultValues: { multiSelect: ['2', '3'] },
    resolver: yupResolver(object({ multiSelect: array().max(1, 'Too many') })),
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)}>
        <CheckboxMultiSelect
          name="multiSelect"
          title="multiSelect"
          options={[
            { label: 'Option 1', value: '1' },
            { label: 'Option 2', value: '2' },
            { label: 'Option 3', value: '3' },
          ]}
          maxSelections={1}
        />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  );
};

describe('CheckboxMultiSelect', () => {
  it('focuses the first option that can take focus when invalid', async () => {
    render(<OverLimitForm />);
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes[0]).toBeDisabled();

    fireEvent.click(screen.getByText(/submit/i));

    await waitFor(() => expect(checkboxes[1]).toHaveFocus());
  });

  beforeEach(() => onSubmit.mockClear());

  it('toggles options', async () => {
    render(<Form />);

    fireEvent.click(screen.getAllByTestId('check-mark-background')[0]);
    fireEvent.click(screen.getAllByTestId('check-mark-background')[1]);
    fireEvent.click(screen.getByText(/submit/i));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ multiSelect: ['2'] })
    );
  });

  it('does not change the value when disabled', async () => {
    render(<Form disabled />);

    screen
      .getAllByRole('checkbox')
      .forEach((checkbox) => expect(checkbox).toBeDisabled());

    fireEvent.click(screen.getAllByTestId('check-mark-background')[0]);
    fireEvent.click(screen.getAllByTestId('check-mark-background')[1]);
    fireEvent.click(screen.getByText(/submit/i));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ multiSelect: ['1'] })
    );
  });

  // Regression test: clicks in the padding of an option box used to do nothing.
  it('toggles an option when its box is clicked outside the label', async () => {
    render(<Form />);

    fireEvent.click(screen.getAllByTestId('check-mark-label')[1]);
    fireEvent.click(screen.getByText(/submit/i));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ multiSelect: ['1', '2'] })
    );
  });

  it('locks the other options once the maximum is reached', async () => {
    render(<Form maxSelections={2} />);

    fireEvent.click(screen.getAllByTestId('check-mark-background')[1]);

    expect(screen.getAllByRole('checkbox')[2]).toBeDisabled();

    fireEvent.click(screen.getAllByTestId('check-mark-background')[2]);
    fireEvent.click(screen.getByText(/submit/i));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ multiSelect: ['1', '2'] })
    );
  });

  it('replaces the pick at a maximum of 1', async () => {
    render(<Form maxSelections={1} />);

    fireEvent.click(screen.getAllByTestId('check-mark-background')[1]);
    fireEvent.click(screen.getByText(/submit/i));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ multiSelect: ['2'] })
    );
  });
});
