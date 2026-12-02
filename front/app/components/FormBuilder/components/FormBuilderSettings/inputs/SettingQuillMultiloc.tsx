import React from 'react';

import { Multiloc } from 'typings';

import { TFieldName } from 'components/UI/Error';
import QuillMultilocWithLocaleSwitcher from 'components/UI/QuillEditor/QuillMultilocWithLocaleSwitcher';

import { SettingError } from '../fieldEditor';

import SettingErrorMessage from './SettingErrorMessage';
import useLocaleDefaults from './useLocaleDefaults';

type Props = {
  id: string;
  valueMultiloc: Multiloc | null | undefined;
  onChange: (multiloc: Multiloc) => void;
  onBlur?: () => void;
  label?: string | JSX.Element | null;
  noAlign?: boolean;
  maxHeight?: string;
  error?: SettingError;
  fieldName?: TFieldName;
};

const SettingQuillMultiloc = ({
  id,
  valueMultiloc,
  onChange,
  onBlur,
  error,
  fieldName,
  ...rest
}: Props) => {
  const localeDefaults = useLocaleDefaults();
  if (!localeDefaults) return null;

  const errorId = error ? `${id}-error` : undefined;

  return (
    <>
      <QuillMultilocWithLocaleSwitcher
        {...rest}
        id={id}
        valueMultiloc={localeDefaults.withDefaults(valueMultiloc)}
        onChange={(multiloc) => onChange(multiloc)}
        onBlur={onBlur}
        ariaInvalid={!!error}
        ariaDescribedBy={errorId}
      />
      <SettingErrorMessage id={errorId} error={error} fieldName={fieldName} />
    </>
  );
};

export default SettingQuillMultiloc;
