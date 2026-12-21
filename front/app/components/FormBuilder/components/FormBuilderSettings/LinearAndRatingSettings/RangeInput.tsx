import React, { useState } from 'react';

import {
  Box,
  Label,
  IconTooltip,
  Text,
  Select,
} from '@citizenlab/cl2-component-library';

import { useIntl } from 'utils/cl-intl';

import LogicDeletionModal from '../../LogicDeletionModal';
import logicDeletionMessages from '../../LogicDeletionModal/messages';
import { FieldEditor } from '../fieldEditor';

import messages from './messages';

interface Props {
  editor: FieldEditor;
  // Whether rules use answers above this maximum, which lowering it deletes.
  isAboveInLogic: (maximum: number) => boolean;
}

const RangeInput = ({ editor: { field, update }, isAboveInLogic }: Props) => {
  const { formatMessage } = useIntl();
  const [confirmingMaximum, setConfirmingMaximum] = useState<number | null>(
    null
  );

  const changeMaximum = (maximum: number) => {
    if (isAboveInLogic(maximum)) {
      setConfirmingMaximum(maximum);
    } else {
      update({ maximum });
    }
  };

  const rangeOptions = [
    { value: 2, label: '2' },
    { value: 3, label: '3' },
    { value: 4, label: '4' },
    { value: 5, label: '5' },
    { value: 6, label: '6' },
    { value: 7, label: '7' },
    { value: 8, label: '8' },
    { value: 9, label: '9' },
    { value: 10, label: '10' },
    { value: 11, label: '11' },
  ].filter((option) =>
    field.input_type === 'rating' ? option.value <= 10 : true
  );

  return (
    <Box marginBottom="8px">
      <Label>
        {formatMessage(messages.range)}
        <IconTooltip
          maxTooltipWidth={250}
          content={formatMessage(messages.selectRangeTooltip)}
        />
      </Label>
      <Box display="flex" gap={'16px'}>
        <Text fontWeight="bold">{'1'}</Text>
        <Text>{formatMessage(messages.toLabel)}</Text>
        <Box width="60px" my="auto">
          <Select
            value={field.maximum}
            options={rangeOptions}
            onChange={(option) => {
              changeMaximum(Number(option.value));
            }}
          />
        </Box>
      </Box>
      <LogicDeletionModal
        opened={confirmingMaximum !== null}
        close={() => setConfirmingMaximum(null)}
        onDelete={() => {
          if (confirmingMaximum !== null) {
            update({ maximum: confirmingMaximum });
          }
        }}
        explanations={[logicDeletionMessages.scaleValueUsedInLogic]}
        confirmQuestion={logicDeletionMessages.confirmLowerMaximum}
        // Choosing an option of the select also fires a click on it, after
        // the change that opened this.
        closeOnClickOutside={false}
      />
    </Box>
  );
};

export default RangeInput;
