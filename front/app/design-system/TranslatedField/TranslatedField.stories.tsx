import React, { useState } from 'react';

import TranslatedField, { TranslationLanguage } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const names: Record<string, string> = {
  en: 'English',
  'nl-BE': 'Nederlands (België)',
  'fr-BE': 'Français (Belgique)',
};

const Example = ({
  initial,
  languageIds,
}: {
  initial: Partial<Record<string, string>>;
  languageIds: string[];
}) => {
  const [values, setValues] = useState(initial);
  const [language, setLanguage] = useState('en');
  const languages: TranslationLanguage[] = languageIds.map((id) => ({
    id,
    name: names[id],
    done: !!values[id]?.trim(),
  }));

  return (
    <div style={{ width: 444 }}>
      <TranslatedField
        label="Title"
        placeholder={`Add a title in ${names[language]}`}
        value={values[language] ?? ''}
        onChange={(text) => setValues({ ...values, [language]: text })}
        languages={languages}
        selectedLanguage={language}
        onLanguageChange={setLanguage}
        hasText={languages.some((option) => option.done)}
      />
    </div>
  );
};

const meta = {
  title: 'Design system/Forms/Translated field',
  component: Example,
  args: { initial: {}, languageIds: Object.keys(names) },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const ToTranslate: Story = {
  args: { initial: { en: 'A new square for Westmere' } },
};

export const Complete: Story = {
  args: {
    initial: {
      en: 'A new square for Westmere',
      'nl-BE': 'Een nieuw plein voor Westmere',
      'fr-BE': 'Une nouvelle place pour Westmere',
    },
  },
};

// A platform with one language gets a plain text field.
export const OneLanguage: Story = {
  args: { initial: {}, languageIds: ['en'] },
};
