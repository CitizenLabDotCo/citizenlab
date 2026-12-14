import React, { ReactNode } from 'react';

import { Toggle } from '@citizenlab/cl2-component-library';

import { TFieldName } from 'components/UI/Error';

import { SettingError } from '../fieldEditor';

import SettingErrorMessage from './SettingErrorMessage';

type Props = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string | JSX.Element | null;
  description?: ReactNode;
  disabled?: boolean;
  error?: SettingError;
  fieldName?: TFieldName;
};

const SettingToggle = ({
  id,
  checked,
  onChange,
  label,
  description,
  disabled,
  error,
  fieldName,
}: Props) => (
  <>
    <Toggle
      id={id}
      checked={checked}
      onChange={() => onChange(!checked)}
      label={label}
      description={description}
      disabled={disabled}
    />
    <SettingErrorMessage error={error} fieldName={fieldName} />
  </>
);

export default SettingToggle;
