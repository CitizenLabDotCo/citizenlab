import React, { ReactNode } from 'react';

import { act, renderHook } from 'utils/testUtils/rtl';

import {
  CommentDraftKind,
  CommentDrafts,
  CommentDraftsContext,
  useCommentDraft,
} from './commentDrafts';

const makeDrafts = (): CommentDrafts => {
  const texts: Partial<Record<CommentDraftKind, string>> = {};
  return {
    read: (kind) => texts[kind] ?? '',
    write: (kind, text) => {
      texts[kind] = text;
    },
  };
};

describe('useCommentDraft', () => {
  it('shows the unposted text again when the form comes back', () => {
    const drafts = makeDrafts();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <CommentDraftsContext.Provider value={drafts}>
        {children}
      </CommentDraftsContext.Provider>
    );

    const first = renderHook(() => useCommentDraft('public'), { wrapper });
    act(() => first.result.current[1]('Unsent reply'));
    first.unmount();

    const again = renderHook(() => useCommentDraft('public'), { wrapper });
    expect(again.result.current[0]).toBe('Unsent reply');

    const other = renderHook(() => useCommentDraft('internal'), { wrapper });
    expect(other.result.current[0]).toBe('');
  });

  it('starts empty each time without drafts', () => {
    const first = renderHook(() => useCommentDraft('public'));
    act(() => first.result.current[1]('Unsent reply'));
    first.unmount();

    const again = renderHook(() => useCommentDraft('public'));
    expect(again.result.current[0]).toBe('');
  });
});
