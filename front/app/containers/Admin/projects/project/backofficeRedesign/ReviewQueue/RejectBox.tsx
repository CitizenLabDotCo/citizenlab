import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import TextField from 'design-system/TextField';

import { RejectReason, rejectReasons } from 'api/input_review_items/types';
import useRejectInputReviewItem from 'api/input_review_items/useRejectInputReviewItem';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { REJECT_REASON_LABELS } from './reasons';
import styles from './ReviewQueue.module.css';

const isRejectReason = (value: string): value is RejectReason =>
  rejectReasons.some((reason) => reason === value);

interface Props {
  itemId: string;
  onCancel: () => void;
}

/** Asks why a message is rejected, before rejecting it. */
const RejectBox = ({ itemId, onCancel }: Props) => {
  const { formatMessage } = useIntl();
  const [reason, setReason] = useState<RejectReason>();
  const [note, setNote] = useState('');
  const { mutate: reject, isPending, isError } = useRejectInputReviewItem();

  return (
    <div className={styles.rejectBox}>
      {isError && (
        <Banner tone="error">{formatMessage(messages.rejectFailed)}</Banner>
      )}
      <RadioGroup
        label={formatMessage(messages.rejectWhy)}
        value={reason ?? null}
        onChange={(value) => {
          if (isRejectReason(value)) setReason(value);
        }}
      >
        {rejectReasons.map((option) => (
          <Radio key={option} value={option}>
            {formatMessage(REJECT_REASON_LABELS[option])}
          </Radio>
        ))}
      </RadioGroup>
      <TextField
        label={formatMessage(messages.rejectNote)}
        value={note}
        onChange={setNote}
      />
      <div className={styles.rejectActions}>
        <Button variant="quiet" size={28} onPress={onCancel}>
          {formatMessage(messages.cancel)}
        </Button>
        <Button
          variant="danger"
          size={28}
          isDisabled={!reason}
          isPending={isPending}
          onPress={() => {
            if (reason) {
              reject({ id: itemId, reject_reason: reason, reject_note: note });
            }
          }}
        >
          {formatMessage(messages.confirmReject)}
        </Button>
      </div>
    </div>
  );
};

export default RejectBox;
