import React from 'react';

import AlertDialog from 'design-system/AlertDialog';

import { useIntl } from 'utils/cl-intl';
import { useBlocker } from 'utils/router';

import messages from '../../messages';

const selectedInput = (search: unknown) =>
  typeof search === 'object' && search !== null && 'selected_idea_id' in search
    ? search.selected_idea_id
    : undefined;

interface Props {
  hasText: boolean;
}

/**
 * In the back office's side panel, asks before a typed comment is lost by
 * leaving the page, closing the panel or opening another input.
 */
const UnpostedCommentGuard = ({ hasText }: Props) => {
  const { formatMessage } = useIntl();

  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      hasText &&
      (current.pathname !== next.pathname ||
        selectedInput(current.search) !== selectedInput(next.search)),
    enableBeforeUnload: hasText,
    withResolver: true,
  });

  if (blocker.status !== 'blocked') return null;

  return (
    <AlertDialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) blocker.reset();
      }}
      title={formatMessage(messages.unpostedCommentTitle)}
      confirmLabel={formatMessage(messages.discardComment)}
      onConfirm={blocker.proceed}
    >
      {formatMessage(messages.unpostedCommentDescription)}
    </AlertDialog>
  );
};

export default UnpostedCommentGuard;
