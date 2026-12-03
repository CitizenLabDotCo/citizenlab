import toLanguages from './toLanguages';

const codes = (locales: Parameters<typeof toLanguages>[0]) =>
  toLanguages(locales, undefined).map((language) => language.code);

describe('toLanguages', () => {
  it('shows the short code of each language', () => {
    expect(codes(['en-GB', 'nl-BE', 'fr-BE'])).toEqual(['EN', 'NL', 'FR']);
  });

  it('keeps the region when two variants of a language are on', () => {
    expect(codes(['nl-BE', 'nl-NL', 'fr-BE'])).toEqual([
      'NL-BE',
      'NL-NL',
      'FR',
    ]);
  });

  it('tells Serbian Cyrillic from Serbian Latin like the front office', () => {
    expect(codes(['sr-SP', 'sr-Latn'])).toEqual(['CP', 'SR']);
  });

  it('keeps the full name and whether the text is done', () => {
    expect(toLanguages(['en-GB', 'nl-BE'], { 'en-GB': 'Hello' })).toEqual([
      { id: 'en-GB', name: 'English (Great Britain)', code: 'EN', done: true },
      { id: 'nl-BE', name: 'Nederlands (België)', code: 'NL', done: false },
    ]);
  });
});
