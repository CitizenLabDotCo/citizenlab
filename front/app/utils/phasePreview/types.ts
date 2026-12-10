import type { IPhaseData, IUpdatedPhaseProperties } from 'api/phases/types';
import type { IProjectData } from 'api/projects/types';

export const PREVIEW_FRAME_NAME = 'govocal-phase-preview';
export type PreviewLifecycle = 'before' | 'open' | 'ended';

export interface PreviewSnapshot {
  project: IProjectData;
  phase: IPhaseData;
  draft: IUpdatedPhaseProperties;
  unsaved?: boolean;
  lifecycle?: PreviewLifecycle;
  showParticipation?: boolean;
  // The saved attachments, in order. The phone reads them itself; a change
  // here tells it to read them again.
  attachmentIds?: string[];
  // Unsaved attachments, as the ids of their files in order. The phone shows
  // these instead of the saved ones until the phase is saved.
  attachmentFileIds?: string[];
}

export type Json = null | boolean | number | string | Json[] | JsonObject;
export interface JsonObject {
  [key: string]: Json | undefined;
}

export const object = (value: Json | undefined): JsonObject =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {};

export const relation = <T extends string>(id: string, type: T) => ({
  data: { id, type },
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isPreviewSnapshot = (value: unknown): value is PreviewSnapshot =>
  isRecord(value) &&
  isRecord(value.project) &&
  typeof value.project.id === 'string' &&
  isRecord(value.project.attributes) &&
  isRecord(value.draft) &&
  (value.unsaved === undefined || typeof value.unsaved === 'boolean') &&
  (value.showParticipation === undefined ||
    typeof value.showParticipation === 'boolean') &&
  (value.attachmentIds === undefined ||
    (Array.isArray(value.attachmentIds) &&
      value.attachmentIds.every((id) => typeof id === 'string'))) &&
  (value.attachmentFileIds === undefined ||
    (Array.isArray(value.attachmentFileIds) &&
      value.attachmentFileIds.every((id) => typeof id === 'string'))) &&
  (value.lifecycle === undefined ||
    value.lifecycle === 'before' ||
    value.lifecycle === 'open' ||
    value.lifecycle === 'ended') &&
  isRecord(value.phase) &&
  typeof value.phase.id === 'string' &&
  isRecord(value.phase.attributes);

// The phase as the manager is editing it: saved attributes with unsaved edits on top.
export const getPreviewPhaseAttributes = ({
  phase,
  draft,
}: {
  phase?: IPhaseData;
  draft: IUpdatedPhaseProperties;
}) => ({ ...phase?.attributes, ...draft });
