import toLanguages from './toLanguages';

const codes = (locales: Parameters<typeof toLanguages>[0]) =>
  toLanguages(locales, undefined).map((language) => language.code);

describe('toLanguages', () => {
  it('shows the full locale of each language, like the old switcher', () => {
    expect(codes(['en-GB', 'nl-BE', 'nl-NL', 'sr-SP'])).toEqual([
      'en-GB',
      'nl-BE',
      'nl-NL',
      'sr-SP',
    ]);
  });

  it('keeps the full name and whether the text is done', () => {
    expect(toLanguages(['en-GB', 'nl-BE'], { 'en-GB': 'Hello' })).toEqual([
      {
        id: 'en-GB',
        name: 'English (Great Britain)',
        code: 'en-GB',
        done: true,
      },
      { id: 'nl-BE', name: 'Nederlands (België)', code: 'nl-BE', done: false },
    ]);
  });
});
