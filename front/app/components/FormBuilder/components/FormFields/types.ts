import {
  ICustomFieldSettingsTab,
  IFlatCreateCustomField,
} from 'api/custom_fields/types';

// What a row can do to the builder's fields. The functions are stable, so
// they don't make memoized rows re-render.
export interface FieldActions {
  onEdit: (id: string, tab: ICustomFieldSettingsTab) => void;
  onDelete: (id: string) => void;
  // Deletes a page and every rule that goes to it.
  onDeletePageAndLogic: (id: string) => void;
  onInsertAfter: (id: string, field: IFlatCreateCustomField) => void;
  // Opens the logic modal on the page or question.
  onOpenLogic: (id: string) => void;
}
