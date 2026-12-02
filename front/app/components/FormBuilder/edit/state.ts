import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

// A field in the builder. `uid` identifies it for as long as the builder is
// open: `id` changes when a new field is saved, or when its type is switched.
export type BuilderField = IFlatCustomField & { uid: string };

export const isBuilderField = (value: unknown): value is BuilderField =>
  typeof value === 'object' &&
  value !== null &&
  'uid' in value &&
  typeof value.uid === 'string' &&
  'input_type' in value;

// The id of a field that isn't saved yet. It isn't sent to the server.
export const newLocalFieldId = () =>
  `${Math.floor(Date.now() * Math.random())}`;

let lastUid = 0;
export const newUid = () => {
  lastUid += 1;
  return `builder-field-${lastUid}`;
};

export const toBuilderFields = (fields: IFlatCustomField[]): BuilderField[] =>
  fields.map((field) => ({ ...field, uid: newUid() }));

// update_all returns the form's fields in the order they were sent. Each one
// keeps its uid, so the open panel and the rows survive the save. If the
// lists don't line up, the fields get new uids.
export const adoptSavedFields = (
  sent: BuilderField[],
  saved: IFlatCustomField[]
): BuilderField[] => {
  // Matching on type rather than id: new fields have no id yet, and a
  // copied form's fields still carry the ids of the form they came from.
  const linedUp =
    saved.length === sent.length &&
    sent.every((field, index) => field.input_type === saved[index].input_type);

  if (!linedUp) return toBuilderFields(saved);
  return saved.map((field, index) => ({ ...field, uid: sent[index].uid }));
};

export const findIndexByUid = (fields: BuilderField[], uid: string) =>
  fields.findIndex((field) => field.uid === uid);

export const replaceField = (
  fields: BuilderField[],
  uid: string,
  update: (field: BuilderField) => BuilderField
): BuilderField[] =>
  fields.map((field) => (field.uid === uid ? update(field) : field));

export const insertField = (
  fields: BuilderField[],
  index: number,
  field: BuilderField
): BuilderField[] => [...fields.slice(0, index), field, ...fields.slice(index)];

export const moveField = (
  fields: BuilderField[],
  from: number,
  to: number
): BuilderField[] => {
  const result = [...fields];
  const [moved] = result.splice(from, 1);
  result.splice(to, 0, moved);
  return result;
};

const isPageReference = (
  pageId: string | null | undefined,
  page: BuilderField
) => !!pageId && (pageId === page.id || pageId === page.temp_id);

export const hasLogicTargeting = (
  fields: BuilderField[],
  page: BuilderField
): boolean =>
  fields.some(({ logic }) =>
    logic.rules
      ? logic.rules.some((rule) => isPageReference(rule.goto_page_id, page))
      : isPageReference(logic.next_page_id, page)
  );

export const removeLogicTargeting = (
  fields: BuilderField[],
  page: BuilderField
): BuilderField[] =>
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
  fields: BuilderField[],
  uid: string
): BuilderField[] => {
  const index = findIndexByUid(fields, uid);
  if (index === -1) return fields;
  const field = fields[index];

  if (field.code && field.input_type !== 'page') {
    return replaceField(fields, uid, (field) => ({ ...field, enabled: false }));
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

  return fields.filter((field) => field.uid !== uid);
};
