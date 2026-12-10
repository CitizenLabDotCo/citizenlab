import React, { useState } from 'react';

import { Input } from '@citizenlab/cl2-component-library';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

interface Props {
  id: string;
  value: number;
  onChange: (value: number) => void;
}

// Keeps what the admin types, so the field can be emptied or hold "-" on the way to a number.
// Only a complete number is stored.
const TypedNumberSetting = ({ id, value, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const [text, setText] = useState(String(value));

  return (
    <Input
      id={id}
      type="number"
      label={formatMessage(messages.number)}
      value={text}
      onChange={(next) => {
        setText(next);
        const typed = Number(next);
        if (next !== '' && Number.isFinite(typed)) onChange(typed);
      }}
    />
  );
};

export default TypedNumberSetting;
