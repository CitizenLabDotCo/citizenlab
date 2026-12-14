import React from 'react';

import { InputMultilocWithLocaleSwitcher } from '@citizenlab/cl2-component-library';
import { Multiloc } from 'typings';

import useLocale from 'hooks/useLocale';

import { TFieldName } from 'components/UI/Error';

import { SettingError } from '../fieldEditor';

import preventEnter from './preventEnter';
import SettingErrorMessage from './SettingErrorMessage';
import useLocaleDefaults from './useLocaleDefaults';

type Props = {
  id: string;
  valueMultiloc: Multiloc | null | undefined;
  onChange: (multiloc: Multiloc) => void;
  onBlur?: () => void;
  label?: string | JSX.Element | null;
  labelTooltipText?: string | JSX.Element | null;
  maxCharCount?: number;
  error?: SettingError;
  fieldName?: TFieldName;
};

const SettingInputMultiloc = ({
  id,
  valueMultiloc,
  onChange,
  onBlur,
  error,
  fieldName,
  ...rest
}: Props) => {
  const localeDefaults = useLocaleDefaults();
  const platformLocale = useLocale();
  if (!localeDefaults) return null;

  const errorId = error ? `${id}-error` : undefined;

  return (
    <>
      <InputMultilocWithLocaleSwitcher
        {...rest}
        id={id}
        type="text"
        locales={localeDefaults.locales}
        valueMultiloc={localeDefaults.withDefaults(valueMultiloc)}
        initiallySelectedLocale={platformLocale}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={preventEnter}
        ariaInvalid={!!error}
        ariaDescribedBy={errorId}
      />
      <SettingErrorMessage id={errorId} error={error} fieldName={fieldName} />
    </>
  );
};

export default SettingInputMultiloc;
