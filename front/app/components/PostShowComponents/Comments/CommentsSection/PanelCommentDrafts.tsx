import React, { ReactNode, useState } from 'react';

import { CommentDraftKind, CommentDraftsContext } from '../commentDrafts';

import UnpostedCommentGuard from './PublicComments/UnpostedCommentGuard';

const PanelCommentDrafts = ({ children }: { children: ReactNode }) => {
  const [texts, setTexts] = useState<Partial<Record<CommentDraftKind, string>>>(
    {}
  );
  const drafts = {
    read: (kind: CommentDraftKind) => texts[kind] ?? '',
    write: (kind: CommentDraftKind, text: string) =>
      setTexts((current) => ({ ...current, [kind]: text })),
  };
  return (
    <CommentDraftsContext.Provider value={drafts}>
      <UnpostedCommentGuard
        hasText={!!(texts.public?.trim() || texts.internal?.trim())}
      />
      {children}
    </CommentDraftsContext.Provider>
  );
};

export default PanelCommentDrafts;
