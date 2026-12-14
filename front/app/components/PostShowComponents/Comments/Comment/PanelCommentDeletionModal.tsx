import React, { useState } from 'react';

import Modal from 'design-system/Modal';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import TextArea from 'design-system/TextArea';

import { DeleteReason, DeleteReasonCode } from 'api/comments/types';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';
import { keys } from 'utils/helperUtils';

import messages from '../messages';

import styles from './PanelComment.module.css';

type ReasonCode = keyof typeof DeleteReasonCode;

const REASON_CODES = keys(DeleteReasonCode);

const REASON_MESSAGES: Record<ReasonCode, MessageDescriptor> = {
  irrelevant: messages.deleteReason_irrelevant,
  inappropriate: messages.deleteReason_inappropriate,
  other: messages.deleteReason_other,
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onDelete: (reason: DeleteReason) => void;
  isPending: boolean;
}

// A moderator who deletes someone else's comment says why; the author is told.
const PanelCommentDeletionModal = ({
  isOpen,
  onClose,
  onDelete,
  isPending,
}: Props) => {
  const { formatMessage } = useIntl();
  const [reasonCode, setReasonCode] = useState<ReasonCode | null>(null);
  const [otherReason, setOtherReason] = useState('');

  const close = () => {
    setReasonCode(null);
    setOtherReason('');
    onClose();
  };

  const disabledReason = !reasonCode
    ? formatMessage(messages.deleteReasonError)
    : reasonCode === 'other' && !otherReason.trim()
    ? formatMessage(messages.deleteReasonDescriptionError)
    : undefined;

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      size={440}
      height="hug"
      title={formatMessage(messages.deleteCommentTitle)}
      description={formatMessage(messages.confirmCommentDeletion)}
      isCloseDisabled={isPending}
      secondaryAction={{
        label: formatMessage(messages.adminCommentDeletionCancelButton),
        isDisabled: isPending,
      }}
      primaryAction={{
        label: formatMessage(messages.adminCommentDeletionConfirmButton),
        isPending,
        disabledReason,
        onPress: () => {
          if (!reasonCode) return;
          onDelete(
            reasonCode === 'other'
              ? { reason_code: reasonCode, other_reason: otherReason }
              : { reason_code: reasonCode }
          );
        },
      }}
    >
      <div className={styles.reason}>
        <RadioGroup
          label={formatMessage(messages.deleteReasonLabel)}
          value={reasonCode}
          onChange={(value) =>
            setReasonCode(REASON_CODES.find((code) => code === value) ?? null)
          }
        >
          {REASON_CODES.map((code) => (
            <Radio key={code} value={code}>
              {formatMessage(REASON_MESSAGES[code])}
            </Radio>
          ))}
        </RadioGroup>
        {reasonCode === 'other' && (
          <TextArea
            label={formatMessage(messages.otherDeleteReasonLabel)}
            value={otherReason}
            onChange={setOtherReason}
          />
        )}
      </div>
    </Modal>
  );
};

export default PanelCommentDeletionModal;
