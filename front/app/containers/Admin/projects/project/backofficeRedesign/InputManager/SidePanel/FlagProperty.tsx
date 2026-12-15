import React, { useState } from 'react';

import AlertDialog from 'design-system/AlertDialog';
import Button from 'design-system/Button';
import Icon from 'design-system/Icon';
import Tooltip, { TooltipTarget } from 'design-system/Tooltip';

import { IIdeaData } from 'api/ideas/types';
import useDeleteIdea from 'api/ideas/useDeleteIdea';
import useDismissSpam from 'api/spam_checks/useDismissSpam';

import warningModalMessages from 'components/WarningModal/messages';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import useInputTermLabels from '../useInputTermLabels';
import useLikelySpamReasons from '../useLikelySpamReasons';

import PropertyRow from './PropertyRow';
import styles from './SidePanel.module.css';

interface Props {
  idea: IIdeaData;
  onDeleted?: () => void;
  // Confirms and deletes a duplicate the caller's way, e.g. a survey
  // response with the response delete dialog, instead of here.
  onDeleteDuplicate?: () => void;
  deleteDuplicateDisabledReason?: string;
}

// What the spam check flagged on the input, with what to do about it: keep
// it, or delete a duplicate, confirmed first and then deleted at once. The
// tooltip says why it was flagged.
const FlagProperty = ({
  idea,
  onDeleted,
  onDeleteDuplicate,
  deleteDuplicateDisabledReason,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm } = useInputTermLabels();
  const reasons = useLikelySpamReasons(idea);
  const { mutate: dismissSpam, isPending: isDismissing } = useDismissSpam();
  const { mutate: deleteIdea, isPending: isDeleting } = useDeleteIdea();
  const [isConfirming, setIsConfirming] = useState(false);

  if (!reasons) return null;

  const spamReasons = idea.attributes.spam_reasons ?? [];
  const isDuplicate = spamReasons.includes('duplicate');
  const label = isDuplicate
    ? messages.flagDuplicate
    : spamReasons.includes('burst')
    ? messages.flagBurst
    : messages.likelySpam;

  const remove = () =>
    deleteIdea(idea.id, {
      onSuccess: () => {
        setIsConfirming(false);
        onDeleted?.();
      },
    });

  return (
    <PropertyRow label={formatMessage(messages.flagRow)}>
      <div className={styles.flag}>
        <Tooltip content={reasons}>
          <TooltipTarget className={styles.flagLabel}>
            <Icon name="flag-16" className={styles.flagIcon} />
            {formatMessage(label)}
          </TooltipTarget>
        </Tooltip>
        <Button
          variant="text"
          isPending={isDismissing}
          onPress={() => dismissSpam([idea.id])}
        >
          {formatMessage(
            isDuplicate ? messages.keepBoth : messages.notAProblem
          )}
        </Button>
        {isDuplicate && (
          <Button
            variant="textDanger"
            disabledReason={deleteDuplicateDisabledReason}
            onPress={onDeleteDuplicate ?? (() => setIsConfirming(true))}
          >
            {formatMessage(messages.deleteDuplicate)}
          </Button>
        )}
      </div>
      <AlertDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        isPending={isDeleting}
        title={formatMessage(messages.deleteTermTitle, { inputTerm })}
        confirmLabel={formatMessage(warningModalMessages.confirm)}
        onConfirm={remove}
      >
        {formatMessage(messages.deleteTermExplanation, { inputTerm })}
      </AlertDialog>
    </PropertyRow>
  );
};

export default FlagProperty;
