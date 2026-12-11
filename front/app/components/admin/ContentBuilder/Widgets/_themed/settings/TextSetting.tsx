import React from 'react';

import { useNode } from '@craftjs/core';
import { Multiloc } from 'typings';

import InputMultilocWithLocaleSwitcher from 'components/UI/InputMultilocWithLocaleSwitcher';
import TextAreaMultilocWithLocaleSwitcher from 'components/UI/TextAreaMultilocWithLocaleSwitcher';

import { optionalMultiloc } from '../props';

interface Props {
  // The widget's multiloc prop this edits.
  prop: string;
  label: string;
  hint?: string;
  multiline?: boolean;
}

// One of a themed widget's texts, in every platform language.
const TextSetting = ({ prop, label, hint, multiline = false }: Props) => {
  // craft stores props as untyped JSON, which the MCP server can write too.
  const {
    id,
    actions: { setProp },
    value,
  } = useNode((node) => ({
    value: optionalMultiloc(node.data.props[prop]),
  }));
  const inputId = `themed-${id}-${prop}`;
  const onChange = (valueMultiloc: Multiloc) =>
    setProp((props: Record<string, unknown>) => {
      props[prop] = valueMultiloc;
    });

  return multiline ? (
    <TextAreaMultilocWithLocaleSwitcher
      id={inputId}
      label={label}
      labelTooltipText={hint}
      valueMultiloc={value}
      onChange={onChange}
    />
  ) : (
    <InputMultilocWithLocaleSwitcher
      id={inputId}
      type="text"
      label={label}
      labelTooltipText={hint}
      valueMultiloc={value}
      onChange={onChange}
    />
  );
};

export default TextSetting;
