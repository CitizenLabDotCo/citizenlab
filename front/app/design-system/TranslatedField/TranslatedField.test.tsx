import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import TranslatedField, { TranslationLanguage } from '.';

const languages: TranslationLanguage[] = [
  { id: 'en', name: 'English', done: true },
  { id: 'nl-BE', name: 'Nederlands (België)', done: false },
  { id: 'fr-BE', name: 'Français (Belgique)', done: false },
];

const props = {
  label: 'Project title',
  value: 'Station Square',
  onChange: jest.fn(),
  languages,
  selectedLanguage: 'en',
  onLanguageChange: jest.fn(),
  hasText: true,
};

describe('TranslatedField', () => {
  it('picks the language inside the field and counts the ones done', () => {
    render(<TranslatedField {...props} />);

    expect(
      screen.getByRole('button', { name: 'Project title: English' })
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Project title' })).toHaveValue(
      'Station Square'
    );
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 languages');
    expect(screen.getByRole('status')).toHaveAttribute(
      'data-status',
      'toTranslate'
    );
  });

  it('stays grey before any text and turns complete once all are done', () => {
    const { rerender } = render(
      <TranslatedField {...props} value="" hasText={false} />
    );
    expect(screen.getByRole('status')).toHaveTextContent('0 of 3 languages');
    expect(screen.getByRole('status')).toHaveAttribute('data-status', 'empty');

    rerender(
      <TranslatedField
        {...props}
        languages={languages.map((language) => ({ ...language, done: true }))}
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3 languages');
    expect(screen.getByRole('status')).toHaveAttribute(
      'data-status',
      'complete'
    );
  });

  it('marks the languages still to translate and picks one', async () => {
    const user = userEvent.setup();
    const onLanguageChange = jest.fn();
    render(<TranslatedField {...props} onLanguageChange={onLanguageChange} />);

    await user.click(
      screen.getByRole('button', { name: 'Project title: English' })
    );
    expect(screen.getByRole('menuitem', { name: 'English' })).toHaveAttribute(
      'data-current'
    );
    await user.click(
      screen.getByRole('menuitem', {
        name: 'Français (Belgique), to translate',
      })
    );

    expect(onLanguageChange).toHaveBeenCalledWith('fr-BE');
  });

  it('shows the language code when the field is wide', () => {
    render(
      <TranslatedField
        {...props}
        languages={[{ ...languages[0], code: 'en-GB' }, languages[1]]}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Project title: English' })
    ).toHaveTextContent(/^en-GB$/);
  });

  describe('under 400 px wide', () => {
    const OriginalResizeObserver = window.ResizeObserver;

    beforeEach(() => {
      window.ResizeObserver = class {
        constructor(private callback: ResizeObserverCallback) {}
        observe() {
          this.callback(
            [{ contentRect: { width: 300 } } as ResizeObserverEntry],
            this as unknown as ResizeObserver
          );
        }
        unobserve() {}
        disconnect() {}
      };
    });

    afterEach(() => {
      window.ResizeObserver = OriginalResizeObserver;
    });

    it('moves the picker above the field with the language code', async () => {
      const user = userEvent.setup();
      render(
        <TranslatedField
          {...props}
          languages={[
            { ...languages[0], code: 'en-GB' },
            { ...languages[1], code: 'NL' },
          ]}
        />
      );

      const picker = screen.getByRole('button', {
        name: 'Project title: English',
      });
      expect(picker).toHaveTextContent(/^en-GB$/);
      expect(screen.getAllByRole('status')).toHaveLength(1);

      await user.click(picker);
      expect(
        screen.getByRole('menuitem', {
          name: 'Nederlands (België), to translate',
        })
      ).toHaveTextContent('Nederlands (België)');
    });
  });

  it('is a plain text field on a one-language platform', () => {
    render(<TranslatedField {...props} languages={[languages[0]]} />);

    expect(
      screen.getByRole('textbox', { name: 'Project title' })
    ).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
