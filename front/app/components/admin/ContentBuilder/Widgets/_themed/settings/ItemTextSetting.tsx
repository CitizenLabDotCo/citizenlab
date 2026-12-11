import React from 'react';

import { Multiloc } from 'typings';

import InputMultilocWithLocaleSwitcher from 'components/UI/InputMultilocWithLocaleSwitcher';
import TextAreaMultilocWithLocaleSwitcher from 'components/UI/TextAreaMultilocWithLocaleSwitcher';

interface Props {
  id: string;
  label: string;
  value?: Multiloc;
  onChange: (value: Multiloc) => void;
  multiline?: boolean;
}

// One text of a list item, in every platform language.
const ItemTextSetting = ({
  id,
  label,
  value,
  onChange,
  multiline = false,
}: Props) =>
  multiline ? (
    <TextAreaMultilocWithLocaleSwitcher
      id={id}
      label={label}
      valueMultiloc={value}
      onChange={onChange}
    />
  ) : (
    <InputMultilocWithLocaleSwitcher
      id={id}
      type="text"
      label={label}
      valueMultiloc={value}
      onChange={onChange}
    />
  );

export default ItemTextSetting;
