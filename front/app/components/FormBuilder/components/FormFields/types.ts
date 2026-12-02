import {
  ICustomFieldSettingsTab,
  IFlatCreateCustomField,
} from 'api/custom_fields/types';

// What a row can do to the builder's fields. The functions are stable, so
// they don't make memoized rows re-render.
export interface FieldActions {
  onEdit: (uid: string, tab: ICustomFieldSettingsTab) => void;
  onDelete: (uid: string) => void;
  // Deletes a page and every rule that goes to it.
  onDeletePageAndLogic: (uid: string) => void;
  onInsertAfter: (uid: string, field: IFlatCreateCustomField) => void;
}
