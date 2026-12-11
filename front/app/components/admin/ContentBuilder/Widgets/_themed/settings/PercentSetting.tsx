import React from 'react';

import { Input } from '@citizenlab/cl2-component-library';

import { toPercent } from '../props';

interface Props {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
}

// A percentage from 0 to 100. The browser's min and max are hints only, so the value is
// clamped too; an empty field is 0.
const PercentSetting = ({ id, label, value, onChange }: Props) => (
  <Input
    id={id}
    type="number"
    min="0"
    max="100"
    step="1"
    label={label}
    value={String(value)}
    onChange={(typed) => onChange(toPercent(typed))}
  />
);

export default PercentSetting;
