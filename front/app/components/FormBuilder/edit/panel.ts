import { ICustomFieldSettingsTab } from 'api/custom_fields/types';

// Which field's settings are open, and which fields the admin has left. Kept
// together so opening a field can mark the one it leaves in a single update.
export type PanelState = {
  // The field whose settings are open, and on which tab.
  selection: { uid: string; tab: ICustomFieldSettingsTab } | undefined;
  // Fields the admin opened and left; their errors show on the canvas.
  visitedUids: ReadonlySet<string>;
};

export const closedPanel: PanelState = {
  selection: undefined,
  visitedUids: new Set(),
};

const markLeft = ({ selection, visitedUids }: PanelState) =>
  selection ? new Set(visitedUids).add(selection.uid) : visitedUids;

// Switching tabs on the open field doesn't count as leaving it.
export const selectField = (
  panel: PanelState,
  uid: string,
  tab: ICustomFieldSettingsTab
): PanelState => ({
  selection: { uid, tab },
  visitedUids:
    panel.selection?.uid === uid ? panel.visitedUids : markLeft(panel),
});

export const closePanel = (panel: PanelState): PanelState => ({
  selection: undefined,
  visitedUids: markLeft(panel),
});

// When the field is gone, e.g. deleted: closes its settings if they're open,
// without marking it as visited.
export const closeIfSelected = (panel: PanelState, uid: string): PanelState =>
  panel.selection?.uid === uid ? { ...panel, selection: undefined } : panel;
