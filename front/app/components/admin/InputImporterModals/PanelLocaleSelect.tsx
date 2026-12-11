import React from 'react';

import { Controller, useFormContext } from 'react-hook-form';

import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';

import { appLocalePairs } from 'containers/App/constants';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// The language the imported forms were filled in, by its name.
const PanelLocaleSelect = () => {
  const { formatMessage } = useIntl();
  const { control } = useFormContext();
  const locales = useAppConfigurationLocales();

  if (!locales) return null;

  return (
    <Controller
      name="locale"
      control={control}
      render={({ field }) => (
        <Select
          label={formatMessage(messages.formLanguage)}
          value={field.value}
          onChange={(value) =>
            field.onChange(locales.find((locale) => locale === value))
          }
          size={36}
        >
          {locales.map((locale) => (
            <ListBoxOption key={locale} id={locale}>
              {appLocalePairs[locale]}
            </ListBoxOption>
          ))}
        </Select>
      )}
    />
  );
};

export default PanelLocaleSelect;
