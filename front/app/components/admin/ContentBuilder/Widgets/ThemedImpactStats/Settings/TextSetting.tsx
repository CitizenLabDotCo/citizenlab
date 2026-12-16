import React from 'react';

import { useNode } from '@craftjs/core';
import { Multiloc } from 'typings';

import InputMultilocWithLocaleSwitcher from 'components/UI/InputMultilocWithLocaleSwitcher';

import { ThemedImpactStatsProps } from '../types';

type TextProp =
  | 'eyebrowMultiloc'
  | 'titleMultiloc'
  | 'titleHighlightMultiloc'
  | 'footnoteMultiloc';

interface Props {
  prop: TextProp;
  label: string;
  hint?: string;
}

const TextSetting = ({ prop, label, hint }: Props) => {
  // craft stores props as untyped JSON. These settings and the MCP server write them, and the
  // back end checks the texts the MCP server writes.
  const {
    actions: { setProp },
    value,
  } = useNode((node) => ({
    value: (node.data.props as ThemedImpactStatsProps)[prop],
  }));

  return (
    <InputMultilocWithLocaleSwitcher
      id={`impact-stats-${prop}`}
      type="text"
      label={label}
      labelTooltipText={hint}
      valueMultiloc={value}
      onChange={(valueMultiloc: Multiloc) =>
        setProp((props: ThemedImpactStatsProps) => {
          props[prop] = valueMultiloc;
        })
      }
    />
  );
};

export default TextSetting;
