import { createContext, useContext, useState } from 'react';

export type CommentDraftKind = 'public' | 'internal';

export interface CommentDrafts {
  read: (kind: CommentDraftKind) => string;
  write: (kind: CommentDraftKind, text: string) => void;
}

// In the back office's side panel, switching between the comment tabs unmounts
// the form of the tab left. The section holds the unposted text of each, so
// coming back to a tab shows what was typed there.
export const CommentDraftsContext = createContext<CommentDrafts | undefined>(
  undefined
);

// The text of a new comment, kept in the section's drafts when there are any.
export const useCommentDraft = (kind: CommentDraftKind) => {
  const drafts = useContext(CommentDraftsContext);
  const [text, setText] = useState(() => drafts?.read(kind) ?? '');

  const change = (next: string) => {
    setText(next);
    drafts?.write(kind, next);
  };

  return [text, change] as const;
};
