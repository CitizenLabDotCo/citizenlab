import { useRef, useState } from 'react';

import fetchAllIdeas from 'api/ideas/fetchAllIdeas';
import { IIdeaData, IIdeaQueryParameters } from 'api/ideas/types';

const useSelection = (
  // The inputs loaded into the list so far.
  listedIdeas: IIdeaData[],
  queryParameters: IIdeaQueryParameters<string | string[]>
) => {
  const [selection, setSelection] = useState<Map<string, IIdeaData>>(new Map());
  const listedIdeasById = new Map(listedIdeas.map((idea) => [idea.id, idea]));
  const [isSelectingAll, setIsSelectingAll] = useState(false);
  const [selectAllFailed, setSelectAllFailed] = useState(false);
  // The sort doesn't change which inputs are listed.
  const { sort: _sort, ...listed } = queryParameters;
  const listKey = JSON.stringify(listed);
  const [selectionListKey, setSelectionListKey] = useState(listKey);
  // Select all fetches every page, so the list or the selection can change
  // before it is done. Its result only applies if neither did.
  const selectAllRequest = useRef(0);
  const currentListKey = useRef(listKey);
  currentListKey.current = listKey;

  // A selection belongs to the list it was made in. Kept across a filter
  // change, batch actions would reach inputs that are no longer listed.
  if (selectionListKey !== listKey) {
    setSelectionListKey(listKey);
    setSelection(new Map());
    setIsSelectingAll(false);
    setSelectAllFailed(false);
  }

  const change = (next: Map<string, IIdeaData>) => {
    selectAllRequest.current += 1;
    setIsSelectingAll(false);
    setSelectAllFailed(false);
    setSelection(next);
  };

  // The table only holds the rows in view, so it reports which of those are
  // ticked; the other inputs keep theirs.
  const selectShown = (shownIds: string[], tickedIds: Set<string>) => {
    const next = new Map(selection);
    shownIds.forEach((id) => {
      const idea = listedIdeasById.get(id);
      if (idea && tickedIds.has(id)) next.set(id, idea);
      else next.delete(id);
    });
    change(next);
  };

  const clear = () => change(new Map());

  const selectAll = async () => {
    const request = ++selectAllRequest.current;
    const requestListKey = listKey;
    const isLatest = () => request === selectAllRequest.current;
    const isCurrent = () =>
      isLatest() && requestListKey === currentListKey.current;

    setIsSelectingAll(true);
    setSelectAllFailed(false);
    try {
      const ideas = await fetchAllIdeas(queryParameters);
      if (isCurrent()) {
        setSelection(new Map(ideas.map((idea) => [idea.id, idea])));
      }
    } catch {
      if (isCurrent()) setSelectAllFailed(true);
    } finally {
      if (isLatest()) setIsSelectingAll(false);
    }
  };

  // A select all still loading would otherwise land on top of this change.
  const stopSelectingAll = () => {
    selectAllRequest.current += 1;
    // Say so, rather than silently keeping the smaller selection.
    if (isSelectingAll) setSelectAllFailed(true);
    setIsSelectingAll(false);
  };

  const refresh = (updated: IIdeaData[]) => {
    stopSelectingAll();
    setSelection((current) => {
      const next = new Map(current);
      updated.forEach((idea) => {
        if (next.has(idea.id)) next.set(idea.id, idea);
      });
      return next;
    });
  };

  const deselect = (ideaIds: string[], originalSelection?: string[]) => {
    stopSelectingAll();
    setSelection((current) => {
      // A slow batch can finish after the manager has chosen different inputs.
      if (
        originalSelection &&
        (current.size !== originalSelection.length ||
          !originalSelection.every((id) => current.has(id)))
      ) {
        return current;
      }

      const next = new Map(current);
      ideaIds.forEach((ideaId) => next.delete(ideaId));
      return next;
    });
  };

  // The listed version first: a selected one can predate an edit.
  const selectedIdeas = [...selection.values()].map(
    (idea) => listedIdeasById.get(idea.id) ?? idea
  );

  return {
    selectedIds: [...selection.keys()],
    selectedIdeas,
    selectShown,
    clear,
    refresh,
    deselect,
    selectAll,
    isSelectingAll,
    selectAllFailed,
  };
};

export default useSelection;
