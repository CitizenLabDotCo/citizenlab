export type TranslationLanguage = {
  id: string;
  // The language's own name, e.g. "Français".
  name: string;
  // The code the picker shows, e.g. "fr-BE". The picker shows the name without one.
  code?: string;
  // Every field it drives has the text it needs in this language.
  done: boolean;
};
