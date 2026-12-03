export type TranslationLanguage = {
  id: string;
  // The language's own name, e.g. "Français".
  name: string;
  // A short code for the picker, e.g. "FR". The picker shows the name without one.
  code?: string;
  // Every field it drives has the text it needs in this language.
  done: boolean;
};
