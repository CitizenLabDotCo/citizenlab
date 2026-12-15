import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import LanguageButtonContext from './LanguageButtonContext';
import MultilocTextField from './MultilocTextField';

jest.mock('hooks/useLocale');
jest.mock('hooks/useAppConfigurationLocales', () =>
  jest.fn(() => ['en', 'nl-BE'])
);

const Fields = () => (
  <LanguageButtonContext.Provider value>
    <MultilocTextField
      label="Survey title"
      placeholder="Add a survey title"
      placeholderInLanguage={(language) => `Add a survey title in ${language}`}
      valueMultiloc={{ en: 'Survey' }}
      onChange={jest.fn()}
    />
    <MultilocTextField
      label="Button"
      valueMultiloc={{ en: 'Take the survey', 'nl-BE': 'Doe mee' }}
      onChange={jest.fn()}
    />
  </LanguageButtonContext.Provider>
);

describe('MultilocTextField in the new back office', () => {
  it('gives every field its own language picker and count', async () => {
    const user = userEvent.setup();
    render(<Fields />);

    const [titleCount, buttonCount] = screen.getAllByRole('status');
    expect(titleCount).toHaveTextContent('1 of 2 languages');
    expect(buttonCount).toHaveTextContent('2 of 2 languages');

    await user.click(
      screen.getByRole('button', { name: 'Survey title: English' })
    );
    await user.click(
      screen.getByRole('menuitem', {
        name: 'Nederlands (België), to translate',
      })
    );

    expect(screen.getByRole('textbox', { name: 'Survey title' })).toHaveValue(
      ''
    );
    expect(
      screen.getByPlaceholderText('Add a survey title in Nederlands (België)')
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Button' })).toHaveValue(
      'Take the survey'
    );
  });
});
