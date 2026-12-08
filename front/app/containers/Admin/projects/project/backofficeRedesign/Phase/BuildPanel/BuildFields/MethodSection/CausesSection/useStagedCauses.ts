import { useState } from 'react';

import { Multiloc } from 'typings';
import { v4 as uuidv4 } from 'uuid';

import { ICauseData } from 'api/causes/types';
import useAddCause from 'api/causes/useAddCause';
import useCauses from 'api/causes/useCauses';
import useDeleteCause from 'api/causes/useDeleteCause';
import useReorderCause from 'api/causes/useReorderCause';
import useUpdateCause from 'api/causes/useUpdateCause';

import {
  CauseFormValues,
  toSubmitValues,
} from 'containers/Admin/projects/project/volunteering/useCauseForm';

import { useRegisterPageSaver } from 'components/admin/PageSaveContext';

export interface StagedCause {
  key: string;
  saved?: ICauseData;
  changes?: CauseFormValues;
}

export const causeTitle = ({ saved, changes }: StagedCause): Multiloc =>
  changes?.title_multiloc ?? saved?.attributes.title_multiloc ?? {};

export const causeImageUrl = ({ saved, changes }: StagedCause) =>
  changes ? changes.image?.[0]?.base64 : saved?.attributes.image?.medium;

export const moveItem = <T>(items: T[], fromIndex: number, toIndex: number) => {
  const moved = [...items];
  moved.splice(toIndex, 0, ...moved.splice(fromIndex, 1));
  return moved;
};

const useStagedCauses = (phaseId: string) => {
  const { data: causes } = useCauses({ phaseId });
  const { mutateAsync: addCause } = useAddCause();
  const { mutateAsync: updateCause } = useUpdateCause();
  const { mutateAsync: deleteCause } = useDeleteCause();
  const { mutateAsync: reorderCause } = useReorderCause();

  const [staged, setStaged] = useState<StagedCause[] | null>(null);
  const [removedIds, setRemovedIds] = useState<string[]>([]);

  const savedList: StagedCause[] = (causes?.data ?? []).map((cause) => ({
    key: cause.id,
    saved: cause,
  }));
  const list = staged ?? savedList;

  const stage = (update: (current: StagedCause[]) => StagedCause[]) =>
    setStaged((staged) => update(staged ?? savedList));

  const add = (changes: CauseFormValues) =>
    stage((current) => [...current, { key: uuidv4(), changes }]);

  const update = (key: string, changes: CauseFormValues) =>
    stage((current) =>
      current.map((cause) =>
        cause.key === key ? { ...cause, changes } : cause
      )
    );

  const move = (fromIndex: number, toIndex: number) =>
    stage((current) => moveItem(current, fromIndex, toIndex));

  const remove = ({ key, saved }: StagedCause) => {
    stage((current) => current.filter((cause) => cause.key !== key));
    if (saved) setRemovedIds((ids) => [...ids, saved.id]);
  };

  // A saved change leaves the stage, so a failed save can be retried without
  // deleting or creating anything twice.
  const settle = (key: string, saved: ICauseData) =>
    setStaged(
      (current) =>
        current &&
        current.map((cause) => (cause.key === key ? { key, saved } : cause))
    );

  const save = async () => {
    if (!staged) return;

    const savedIds = new Map<string, string>();
    staged.forEach(({ key, saved }) => saved && savedIds.set(key, saved.id));

    await Promise.all(
      removedIds.map(async (id) => {
        await deleteCause(id);
        setRemovedIds((ids) => ids.filter((removedId) => removedId !== id));
      })
    );
    await Promise.all(
      staged.flatMap(({ key, saved, changes }) =>
        saved && changes
          ? [
              updateCause({
                id: saved.id,
                requestBody: toSubmitValues(changes),
              }).then(({ data }) => settle(key, data)),
            ]
          : []
      )
    );
    for (const { key, saved, changes } of staged) {
      if (!saved && changes) {
        const { data } = await addCause({
          phase_id: phaseId,
          ...toSubmitValues(changes),
        });
        savedIds.set(key, data.id);
        settle(key, data);
      }
    }

    // The server keeps the saved causes in their old order and puts new ones
    // last. Move each cause that is not in its place yet, from the top down.
    const order = staged.flatMap(({ key }) => savedIds.get(key) ?? []);
    let serverOrder = [
      ...(causes?.data ?? [])
        .map(({ id }) => id)
        .filter((id) => !removedIds.includes(id)),
      ...staged.flatMap(({ key, saved }) =>
        saved ? [] : savedIds.get(key) ?? []
      ),
    ];
    for (const [ordering, id] of order.entries()) {
      if (serverOrder[ordering] !== id) {
        await reorderCause({ id, ordering });
        serverOrder = moveItem(serverOrder, serverOrder.indexOf(id), ordering);
      }
    }

    setStaged(null);
    setRemovedIds([]);
  };

  useRegisterPageSaver('causes', { dirty: staged !== null, save });

  return { list, add, update, move, remove };
};

export default useStagedCauses;
