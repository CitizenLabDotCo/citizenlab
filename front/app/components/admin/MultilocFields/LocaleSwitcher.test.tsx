import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import LocaleSwitcher from './LocaleSwitcher';

const props = {
  'aria-label': 'Title',
  locales: ['en', 'nl-BE'] as const,
  selectedLocale: 'en' as const,
  onChange: jest.fn(),
  valueMultiloc: { en: 'Park renewal' },
};

describe('LocaleSwitcher', () => {
  it('keeps the segmented switcher outside the new back office', () => {
    render(<LocaleSwitcher {...props} locales={[...props.locales]} />);

    expect(screen.getByRole('radiogroup', { name: 'Title' })).toBeVisible();
  });
});
