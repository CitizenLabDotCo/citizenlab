import { ICustomFieldSettingsTab } from 'api/custom_fields/types';

// Which field's settings are open, and which fields the admin has left. Kept
// together so opening a field can mark the one it leaves in a single update.
export type PanelState = {
  // The field whose settings are open, and on which tab.
  selection: { id: string; tab: ICustomFieldSettingsTab } | undefined;
  // Fields the admin opened and left; their errors show on the canvas.
  visitedIds: ReadonlySet<string>;
};

export const closedPanel: PanelState = {
  selection: undefined,
  visitedIds: new Set(),
};

const markLeft = ({ selection, visitedIds }: PanelState) =>
  selection ? new Set(visitedIds).add(selection.id) : visitedIds;

// Switching tabs on the open field doesn't count as leaving it.
export const selectField = (
  panel: PanelState,
  id: string,
  tab: ICustomFieldSettingsTab
): PanelState => ({
  selection: { id, tab },
  visitedIds: panel.selection?.id === id ? panel.visitedIds : markLeft(panel),
});

export const closePanel = (panel: PanelState): PanelState => ({
  selection: undefined,
  visitedIds: markLeft(panel),
});

// When the field is gone, e.g. deleted: closes its settings if they're open,
// without marking it as visited.
export const closeIfSelected = (panel: PanelState, id: string): PanelState =>
  panel.selection?.id === id ? { ...panel, selection: undefined } : panel;

// A field gets a new id when its type is switched: its settings stay open.
export const followNewId = (
  panel: PanelState,
  oldId: string,
  newId: string
): PanelState =>
  panel.selection?.id === oldId
    ? { ...panel, selection: { ...panel.selection, id: newId } }
    : panel;
