interface ManageTagsState {
  // Tags listed, less one waiting to be deleted.
  shownCount: number;
  // A delete waits for its Undo window: the row with Undo must stay.
  hasPendingDelete: boolean;
}

// Manage tags shows while there are tags to manage, or a delete to undo.
const showsManageTags = ({ shownCount, hasPendingDelete }: ManageTagsState) =>
  shownCount > 0 || hasPendingDelete;

export default showsManageTags;
