import {
  IFlatCreateCustomField,
  IFlatCustomField,
} from 'api/custom_fields/types';

import { moveJumps, setQuestionRules } from './logic';

// A field that isn't saved yet doesn't have what the server adds, like its
// `key` or `created_at`, which the saved field type requires. The builder
// holds it with the saved fields, and doesn't rely on those until it's saved.
export const asBuilderField = (field: IFlatCreateCustomField) =>
  field as IFlatCustomField;

export const findIndexById = (fields: IFlatCustomField[], id: string) =>
  fields.findIndex((field) => field.id === id);

export const replaceField = (
  fields: IFlatCustomField[],
  id: string,
  update: (field: IFlatCustomField) => IFlatCustomField
): IFlatCustomField[] =>
  fields.map((field) => (field.id === id ? update(field) : field));

export const insertField = (
  fields: IFlatCustomField[],
  index: number,
  field: IFlatCustomField
): IFlatCustomField[] => [
  ...fields.slice(0, index),
  field,
  ...fields.slice(index),
];

export const moveField = (
  fields: IFlatCustomField[],
  from: number,
  to: number
): IFlatCustomField[] => {
  const result = [...fields];
  const [moved] = result.splice(from, 1);
  result.splice(to, 0, moved);
  return result;
};

// Built-in fields are disabled instead of deleted. A deleted question's rules
// go with it. A deleted page's questions join the page before it; those of the
// first page move to the next page. Its jumps go with them, after those of
// the page that gets them.
export const deleteField = (
  fields: IFlatCustomField[],
  id: string
): IFlatCustomField[] => {
  const index = findIndexById(fields, id);
  if (index === -1) return fields;
  const field = fields[index];

  if (field.code && field.input_type !== 'page') {
    return replaceField(fields, id, (field) => ({ ...field, enabled: false }));
  }

  if (field.input_type !== 'page') {
    return setQuestionRules(fields, id, []).filter((field) => field.id !== id);
  }

  if (index === 0) {
    const nextPageIndex = fields.findIndex(
      (field, i) => i !== 0 && field.input_type === 'page'
    );
    if (nextPageIndex === -1) return fields.slice(1);
    const moved = moveJumps(fields, field, fields[nextPageIndex].id);
    return [
      moved[nextPageIndex],
      ...moved.slice(1, nextPageIndex),
      ...moved.slice(nextPageIndex + 1),
    ];
  }

  const previousPage = fields
    .slice(0, index)
    .reverse()
    .find((field) => field.input_type === 'page');
  const moved = previousPage
    ? moveJumps(fields, field, previousPage.id)
    : fields;
  return moved.filter((field) => field.id !== id);
};
