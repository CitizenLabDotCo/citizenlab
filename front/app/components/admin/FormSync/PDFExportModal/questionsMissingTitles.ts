import { Multiloc, SupportedLocale } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

const hasTitle = (multiloc: Multiloc | undefined, locale: SupportedLocale) =>
  !!multiloc?.[locale]?.trim();

// The questions on the PDF that have no title in its language, or an option
// without one. The PDF can't show them in that language, and the import only
// reads titles in the language the form was printed in.
const questionsMissingTitles = (
  fields: IFlatCustomField[],
  locale: SupportedLocale
) =>
  fields.filter(
    (field) =>
      field.enabled &&
      field.include_in_printed_form !== false &&
      field.input_type !== 'page' &&
      field.input_type !== 'cosponsor_ids' &&
      (!hasTitle(field.title_multiloc, locale) ||
        (field.options ?? []).some(
          (option) => !hasTitle(option.title_multiloc, locale)
        ))
  );

export default questionsMissingTitles;
