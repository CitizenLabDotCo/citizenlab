import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { TranslationLanguage } from '../TranslatedField';

import TranslatedTextArea from '.';

const languages: TranslationLanguage[] = [
  { id: 'en', name: 'English', done: true },
  { id: 'nl-BE', name: 'Nederlands (België)', done: false },
];

const props = {
  label: 'Description',
  value: 'A new square for Westmere',
  onChange: jest.fn(),
  languages,
  selectedLanguage: 'en',
  onLanguageChange: jest.fn(),
  hasText: true,
};

describe('TranslatedTextArea', () => {
  it('puts the language picker and the count in a bar above the text', async () => {
    const user = userEvent.setup();
    const onLanguageChange = jest.fn();
    render(
      <TranslatedTextArea {...props} onLanguageChange={onLanguageChange} />
    );

    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'A new square for Westmere'
    );
    expect(screen.getByRole('status')).toHaveTextContent('1 of 2 languages');

    await user.click(
      screen.getByRole('button', { name: 'Description: English' })
    );
    await user.click(
      screen.getByRole('menuitem', {
        name: 'Nederlands (België), to translate',
      })
    );
    expect(onLanguageChange).toHaveBeenCalledWith('nl-BE');
  });

  it('is a plain text area on a one-language platform', () => {
    render(<TranslatedTextArea {...props} languages={[languages[0]]} />);

    expect(screen.getByRole('textbox', { name: 'Description' })).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
