import React from 'react';

import { screen, render, fireEvent, waitFor } from 'utils/testUtils/rtl';

import { AddFieldScreen } from './AddFieldScreen';

jest.mock('hooks/useAppConfigurationLocales', () => jest.fn(() => ['en']));
jest.mock('hooks/useLocale', () => jest.fn(() => 'en'));

const mockAddCustomField = jest.fn();
jest.mock('api/user_custom_fields/useAddUserCustomField', () =>
  jest.fn(() => ({ mutateAsync: mockAddCustomField }))
);
jest.mock('api/custom_field_options/useAddCustomFieldOption', () =>
  jest.fn(() => ({ mutateAsync: jest.fn() }))
);

describe('<AddFieldScreen />', () => {
  beforeEach(() => {
    mockAddCustomField.mockReset();
    mockAddCustomField.mockResolvedValue({ data: { id: 'field-1' } });
  });

  it('creates a question when the description is left empty', async () => {
    const setShowAddFieldPage = jest.fn();
    render(
      <AddFieldScreen
        setShowAddFieldPage={setShowAddFieldPage}
        defaultValues={{
          input_type: 'text',
          title_multiloc: { en: 'House number' },
          options: [],
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create a question' }));

    await waitFor(() => {
      expect(mockAddCustomField).toHaveBeenCalledWith(
        expect.objectContaining({
          title_multiloc: { en: 'House number' },
        })
      );
    });
    expect(
      screen.queryByText('Please fill in the description in all languages')
    ).not.toBeInTheDocument();
  });
});

describe('<AddFieldScreen /> validation', () => {
  beforeEach(() => {
    mockAddCustomField.mockReset();
    mockAddCustomField.mockResolvedValue({ data: { id: 'field-1' } });
  });

  it('sends the description when it is filled in', async () => {
    render(
      <AddFieldScreen
        setShowAddFieldPage={jest.fn()}
        defaultValues={{
          input_type: 'text',
          title_multiloc: { en: 'House number' },
          description_multiloc: { en: 'Your house number' },
          options: [],
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create a question' }));

    await waitFor(() => {
      expect(mockAddCustomField).toHaveBeenCalledWith(
        expect.objectContaining({
          description_multiloc: { en: 'Your house number' },
        })
      );
    });
  });

  it('does not create a question when the title is empty', async () => {
    render(
      <AddFieldScreen
        setShowAddFieldPage={jest.fn()}
        defaultValues={{
          input_type: 'text',
          title_multiloc: { en: '' },
          options: [],
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create a question' }));

    expect(
      await screen.findByText('Please fill in the title in all languages')
    ).toBeInTheDocument();
    expect(mockAddCustomField).not.toHaveBeenCalled();
  });
});
