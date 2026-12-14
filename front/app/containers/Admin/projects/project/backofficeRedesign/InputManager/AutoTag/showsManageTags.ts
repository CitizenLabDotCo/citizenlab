interface ManageTagsState {
  // An Auto-tag run is writing tags: the list waits until it ends.
  isRunning: boolean;
  // Tags listed, less one waiting to be deleted.
  shownCount: number;
  // A delete waits for its Undo window: the row with Undo must stay.
  hasPendingDelete: boolean;
}

// Manage tags shows while there are tags to manage, or a delete to undo,
// except during an Auto-tag run, as the tag list always did.
const showsManageTags = ({
  isRunning,
  shownCount,
  hasPendingDelete,
}: ManageTagsState) => !isRunning && (shownCount > 0 || hasPendingDelete);

export default showsManageTags;
