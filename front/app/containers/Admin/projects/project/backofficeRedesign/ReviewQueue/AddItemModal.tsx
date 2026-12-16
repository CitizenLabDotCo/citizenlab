import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import DropZone from 'design-system/DropZone';
import { ListBoxOption } from 'design-system/ListBox';
import Modal from 'design-system/Modal';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import Select from 'design-system/Select';
import Text from 'design-system/Text';
import TextArea from 'design-system/TextArea';
import TextField from 'design-system/TextField';

import { InputReviewKind } from 'api/input_review_items/types';
import useAddInputReviewItem from 'api/input_review_items/useAddInputReviewItem';
import { ManualChannel, manualChannels } from 'api/manual_responses/types';
import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_LABELS, manualChannelsOn } from '../InputManager/channels';

import messages from './messages';
import styles from './ReviewQueue.module.css';

const isManualChannel = (value: unknown): value is ManualChannel =>
  manualChannels.some((channel) => channel === value);

interface Props {
  phase: IPhaseData;
  onClose: () => void;
}

/**
 * A manager adding a message received on another channel: pasted, or read
 * from a text file in the browser. AI reads it once it is in the queue.
 */
const AddItemModal = ({ phase, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const channels = manualChannelsOn(phase);
  const [channel, setChannel] = useState<ManualChannel>(
    // Phone is always on.
    channels.includes('whatsapp') ? 'whatsapp' : 'phone'
  );
  const [kind, setKind] = useState<InputReviewKind>('structured');
  const [fromLabel, setFromLabel] = useState('');
  const [rawText, setRawText] = useState('');
  // Calls and voicemails come in as a written transcript.
  const isSpoken = channel === 'audio' || channel === 'phone';
  const { mutate: addItem, isPending, isError } = useAddInputReviewItem();

  const loadFile = async (files: File[]) => {
    const file = files.at(0);
    if (file) setRawText(await file.text());
  };

  const save = () =>
    addItem(
      {
        phaseId: phase.id,
        channel,
        kind,
        raw_text: rawText,
        from_label: fromLabel || undefined,
      },
      { onSuccess: onClose }
    );

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen && !isPending) onClose();
      }}
      title={formatMessage(messages.addFromSource)}
      description={formatMessage(messages.addFromChannelDescription)}
      primaryAction={{
        label: formatMessage(messages.addToQueue),
        onPress: save,
        isPending,
        isDisabled: rawText.trim() === '',
      }}
      secondaryAction={{ label: formatMessage(messages.cancel) }}
      isCloseDisabled={isPending}
    >
      <div className={styles.form}>
        {isError && (
          <Banner tone="error">{formatMessage(messages.addFailed)}</Banner>
        )}
        <Select
          label={formatMessage(messages.receivedBy)}
          value={channel}
          onChange={(value) => {
            if (isManualChannel(value)) setChannel(value);
          }}
        >
          {channels.map((option) => (
            <ListBoxOption key={option} id={option}>
              {formatMessage(CHANNEL_LABELS[option])}
            </ListBoxOption>
          ))}
        </Select>
        <RadioGroup
          label={formatMessage(messages.kind)}
          value={kind}
          onChange={(value) =>
            setKind(value === 'group_chat' ? 'group_chat' : 'structured')
          }
        >
          <Radio value="structured">
            {formatMessage(messages.kindStructured)}
          </Radio>
          <Radio value="group_chat">
            {formatMessage(messages.kindGroupChat)}
          </Radio>
        </RadioGroup>
        <TextField
          label={formatMessage(messages.fromLabel)}
          description={formatMessage(messages.fromLabelHint)}
          value={fromLabel}
          onChange={setFromLabel}
        />
        <TextArea
          label={formatMessage(
            isSpoken ? messages.transcript : messages.message
          )}
          value={rawText}
          onChange={setRawText}
        />
        <DropZone
          aria-label={formatMessage(messages.loadTextFile)}
          acceptedFileTypes={['text/plain']}
          onSelect={loadFile}
        />
        <Text variant="small" tone="secondary">
          {formatMessage(
            isSpoken ? messages.transcriptHint : messages.textFileHint
          )}
        </Text>
      </div>
    </Modal>
  );
};

export default AddItemModal;
