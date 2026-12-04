import { v4 as uuidv4 } from 'uuid';

import {
  IFlatCreateCustomField,
  IFlatCustomField,
  LogicType,
} from 'api/custom_fields/types';

// The id of a new field, option or matrix statement. The server creates it with
// the id it's sent, so the id stays the same once it's saved, and logic can
// point to a new page or option by it.
export const newId = () => uuidv4();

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

const isPageReference = (
  pageId: string | null | undefined,
  page: IFlatCustomField
) => !!pageId && pageId === page.id;

export const hasLogicTargeting = (
  fields: IFlatCustomField[],
  page: IFlatCustomField
): boolean =>
  fields.some(({ logic }) =>
    logic.rules
      ? logic.rules.some((rule) => isPageReference(rule.goto_page_id, page))
      : isPageReference(logic.next_page_id, page)
  );

export const removeLogicTargeting = (
  fields: IFlatCustomField[],
  page: IFlatCustomField
): IFlatCustomField[] =>
  fields.map((field) => {
    const { logic } = field;
    if (logic.rules) {
      const rules = logic.rules.filter(
        (rule) => !isPageReference(rule.goto_page_id, page)
      );
      if (rules.length === logic.rules.length) return field;
      return { ...field, logic: { ...logic, rules } };
    }
    if (isPageReference(logic.next_page_id, page)) {
      const emptyLogic: LogicType = {};
      return { ...field, logic: emptyLogic };
    }
    return field;
  });

// Built-in fields are disabled instead of deleted. When the first page is
// deleted, its questions move to the next page.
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

  if (index === 0 && field.input_type === 'page') {
    const nextPageIndex = fields.findIndex(
      (field, i) => i !== 0 && field.input_type === 'page'
    );
    if (nextPageIndex !== -1) {
      return [
        fields[nextPageIndex],
        ...fields.slice(1, nextPageIndex),
        ...fields.slice(nextPageIndex + 1),
      ];
    }
  }

  return fields.filter((field) => field.id !== id);
};
