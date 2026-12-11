import React from 'react';

import {
  Box,
  CheckboxWithLabel,
  Label,
  Text,
} from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';
import { MessageDescriptor } from 'react-intl';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';

import { useIntl } from 'utils/cl-intl';
import useFormatMessageWithLocale from 'utils/cl-intl/useFormatMessageWithLocale';

import {
  DEFAULT_SUBLINES,
  FIGURE_LABELS,
  MAX_STATS,
  METRICS,
  MIN_STATS,
  toStats,
} from '../figures';
import messages from '../messages';
import { Metric, Stat, ThemedImpactStatsProps } from '../types';

import StatSetting from './StatSetting';

const StatsSetting = () => {
  const { formatMessage } = useIntl();
  const formatMessageWithLocale = useFormatMessageWithLocale();
  const appConfigurationLocales = useAppConfigurationLocales();
  // craft stores props as untyped JSON; toStats keeps only what can be drawn as stats.
  const {
    actions: { setProp },
    stats,
  } = useNode((node) => ({
    stats: toStats((node.data.props as ThemedImpactStatsProps).stats),
  }));

  if (!appConfigurationLocales || !formatMessageWithLocale) return null;

  const toMultiloc = (message: MessageDescriptor) =>
    createMultiloc(appConfigurationLocales, (locale) =>
      formatMessageWithLocale(locale, message)
    );

  const save = (next: Stat[]) =>
    setProp((props: ThemedImpactStatsProps) => {
      props.stats = next;
    });

  // A ticked figure takes its place in the list's order, with its default texts.
  const toggle = (metric: Metric) => {
    if (stats.some(({ figure }) => figure === metric)) {
      save(stats.filter(({ figure }) => figure !== metric));
      return;
    }
    const subline = DEFAULT_SUBLINES[metric];
    save(
      toStats([
        ...stats,
        {
          figure: metric,
          labelMultiloc: toMultiloc(FIGURE_LABELS[metric]),
          sublineMultiloc: subline && toMultiloc(subline),
        },
      ])
    );
  };

  const count = stats.length;
  const atMax = count >= MAX_STATS;
  const atMin = count <= MIN_STATS;

  return (
    <Box display="flex" flexDirection="column" gap="24px">
      <Box role="group" aria-labelledby="impact-stats-metrics-label">
        <Label id="impact-stats-metrics-label">
          {formatMessage(messages.metrics)}
        </Label>
        <Text m="0" mb="12px" fontSize="s" color="textSecondary">
          {formatMessage(messages.metricsHint)}
        </Text>
        <Box display="flex" flexDirection="column" gap="8px">
          {METRICS.map((metric) => {
            const checked = stats.some(({ figure }) => figure === metric);
            return (
              <CheckboxWithLabel
                key={metric}
                dataCy={`e2e-impact-stats-metric-${metric}`}
                label={formatMessage(FIGURE_LABELS[metric])}
                checked={checked}
                disabled={checked ? atMin : atMax}
                onChange={() => toggle(metric)}
              />
            );
          })}
        </Box>
        <Text
          m="0"
          mt="12px"
          fontSize="s"
          color="textSecondary"
          aria-live="polite"
        >
          {formatMessage(messages.metricsCount, { count, max: MAX_STATS })}
          {atMax && ` ${formatMessage(messages.metricsAtMax)}`}
          {atMin &&
            ` ${formatMessage(messages.metricsAtMin, { min: MIN_STATS })}`}
        </Text>
      </Box>
      {stats.map((stat) => (
        <StatSetting
          key={stat.figure}
          stat={stat}
          onChange={(changed) =>
            save(
              stats.map((other) =>
                other.figure === stat.figure ? changed : other
              )
            )
          }
        />
      ))}
    </Box>
  );
};

export default StatsSetting;
