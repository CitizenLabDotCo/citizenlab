import { v4 as uuidv4 } from 'uuid';

import {
  IFlatCustomField,
  IMatrixStatementsType,
  IOptionsType,
  LogicType,
} from 'api/custom_fields/types';

const remapIds = (
  value: unknown,
  idMapping: Record<string, string>
): unknown => {
  if (typeof value === 'string') return idMapping[value] ?? value;
  if (Array.isArray(value)) {
    return value.map((item) => remapIds(item, idMapping));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        remapIds(item, idMapping),
      ])
    );
  }
  return value;
};

// Function to replace all IDs with new UUIDs and update logic references
export const replaceIdsWithNewUuids = (
  fields: IFlatCustomField[]
): IFlatCustomField[] => {
  const idMapping: Record<string, string> = {};

  // First pass: collect all IDs and generate new UUIDs
  for (const field of fields) {
    idMapping[field.id] = uuidv4();

    field.options?.forEach((option) => {
      if (option.id) {
        idMapping[option.id] = uuidv4();
      }
    });

    field.matrix_statements?.forEach((statement) => {
      idMapping[statement.id] = uuidv4();
    });
  }

  // Second pass: replace IDs and update logic references
  const replaceIds = (field: IFlatCustomField): IFlatCustomField => {
    const result: IFlatCustomField = { ...field };

    // Replace field ID
    if (idMapping[field.id]) {
      result.id = idMapping[field.id];
    }

    // Replace option IDs
    if (field.options) {
      result.options = field.options.map((option: IOptionsType) => ({
        ...option,
        id:
          option.id && idMapping[option.id] ? idMapping[option.id] : option.id,
      }));
    }

    // Replace matrix statement IDs
    if (field.matrix_statements) {
      result.matrix_statements = field.matrix_statements.map(
        (statement: IMatrixStatementsType) => ({
          ...statement,
          id: idMapping[statement.id] ?? statement.id,
        })
      );
    }

    // Logic refers to fields, options and pages by id.
    result.logic = remapIds(field.logic, idMapping) as LogicType;

    return result;
  };

  return fields.map(replaceIds);
};

// Sometimes we need to replace UUIDs in partially copied JSON snippets
// that are not parsable as JSON.
const UUID_REGEX =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export const replaceUuidsInText = (text: string): string => {
  const mapping: Record<string, string> = {};
  return text.replace(UUID_REGEX, (match) => {
    const key = match.toLowerCase();
    if (!mapping[key]) {
      mapping[key] = uuidv4();
    }
    return mapping[key];
  });
};
