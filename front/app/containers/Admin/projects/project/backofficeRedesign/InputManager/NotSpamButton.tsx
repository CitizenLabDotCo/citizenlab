import React from 'react';

import Button from 'design-system/Button';

import useDismissSpam from 'api/spam_checks/useDismissSpam';

import { useIntl } from 'utils/cl-intl';

import { BatchFeedback } from './BatchBar/useBatchFeedback';
import messages from './messages';

interface Props {
  ideaIds: string[];
  onFeedback?: (feedback: BatchFeedback) => void;
  onDone?: () => void;
  // In a selection bar, beside its other batch actions.
  isCompact?: boolean;
}

// Marks inputs as not spam: they are only flagged again for a new reason.
const NotSpamButton = ({
  ideaIds,
  onFeedback,
  onDone,
  isCompact = false,
}: Props) => {
  const { formatMessage } = useIntl();
  const { mutate: dismissSpam, isPending } = useDismissSpam();

  const handlePress = () =>
    dismissSpam(ideaIds, {
      onSuccess: () => {
        onFeedback?.({
          state: 'done',
          message: formatMessage(messages.notSpamDone, {
            count: ideaIds.length,
          }),
        });
        onDone?.();
      },
      onError: () =>
        onFeedback?.({
          state: 'failed',
          message: formatMessage(messages.notSpamFailed),
        }),
    });

  return (
    <Button
      size={28}
      isCompact={isCompact}
      icon="circle-check-filled-16"
      isPending={isPending}
      onPress={handlePress}
    >
      {formatMessage(messages.notSpam)}
    </Button>
  );
};

export default NotSpamButton;
