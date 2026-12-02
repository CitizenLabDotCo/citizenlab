import React, { useState } from 'react';

import { TranslationLanguage } from '../TranslatedField';

import TranslatedTextArea from '.';

import type { Meta, StoryObj } from '@storybook/react';

const names: Record<string, string> = {
  en: 'English',
  'nl-BE': 'Nederlands (België)',
  'fr-BE': 'Français (Belgique)',
};

const Example = ({ initial }: { initial: Partial<Record<string, string>> }) => {
  const [values, setValues] = useState(initial);
  const [language, setLanguage] = useState('en');
  const languages: TranslationLanguage[] = Object.keys(names).map((id) => ({
    id,
    name: names[id],
    done: !!values[id]?.trim(),
  }));

  return (
    <div style={{ width: 444 }}>
      <TranslatedTextArea
        label="Description"
        placeholder={`Add a short description in ${names[language]}`}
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
  title: 'Design system/Forms/Translated text area',
  component: Example,
  args: { initial: {} },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const ToTranslate: Story = {
  args: { initial: { en: 'A new square for Westmere, with more trees.' } },
};

export const Complete: Story = {
  args: {
    initial: {
      en: 'A new square for Westmere, with more trees.',
      'nl-BE': 'Een nieuw plein voor Westmere, met meer bomen.',
      'fr-BE': 'Une nouvelle place pour Westmere, avec plus d’arbres.',
    },
  },
};
