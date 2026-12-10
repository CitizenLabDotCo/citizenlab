import React from 'react';

import { Box, Label, Text } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';
import { MessageDescriptor } from 'react-intl';
import { Multiloc } from 'typings';
import { v4 as uuidv4 } from 'uuid';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';

import ButtonWithLink from 'components/UI/ButtonWithLink';

import { useIntl } from 'utils/cl-intl';
import useFormatMessageWithLocale from 'utils/cl-intl/useFormatMessageWithLocale';

import { FIGURE_LABELS, toStats } from '../figures';
import messages from '../messages';
import { LiveStat, ScopeType, Stat, ThemedImpactStatsProps } from '../types';

import StatSetting from './StatSetting';
import useStatusTitles from './useStatusTitles';

const MAX_STATS = 4;

interface Props {
  scopeType: ScopeType;
}

const StatsSetting = ({ scopeType }: Props) => {
  const { formatMessage } = useIntl();
  const formatMessageWithLocale = useFormatMessageWithLocale();
  const appConfigurationLocales = useAppConfigurationLocales();
  const statusTitles = useStatusTitles();
  // craft stores props as untyped JSON; toStats drops anything that is not a stat.
  const {
    actions: { setProp },
    stats,
  } = useNode((node) => ({
    stats: toStats((node.data.props as ThemedImpactStatsProps).stats),
  }));

  if (!appConfigurationLocales || !formatMessageWithLocale || !statusTitles) {
    return null;
  }

  const toMultiloc = (message: MessageDescriptor) =>
    createMultiloc(appConfigurationLocales, (locale) =>
      formatMessageWithLocale(locale, message)
    );

  const defaultLabel = (stat: LiveStat): Multiloc | undefined =>
    stat.figure === 'inputs_by_status'
      ? statusTitles[stat.statusCode]
      : toMultiloc(FIGURE_LABELS[stat.figure]);

  const save = (next: Stat[]) =>
    setProp((props: ThemedImpactStatsProps) => {
      props.stats = next;
    });

  const add = () =>
    save([
      ...stats,
      {
        id: uuidv4(),
        source: 'live',
        figure: 'participants',
        labelMultiloc: toMultiloc(FIGURE_LABELS.participants),
      },
    ]);

  const move = (index: number, offset: -1 | 1) => {
    const next = [...stats];
    const [stat] = next.splice(index, 1);
    next.splice(index + offset, 0, stat);
    save(next);
  };

  return (
    <Box display="flex" flexDirection="column" gap="12px">
      <Label>{formatMessage(messages.stats)}</Label>
      {stats.map((stat, index) => (
        <StatSetting
          key={stat.id}
          stat={stat}
          index={index}
          count={stats.length}
          scopeType={scopeType}
          statusTitles={statusTitles}
          defaultLabel={defaultLabel}
          onChange={(changed) =>
            save(stats.map((other) => (other.id === stat.id ? changed : other)))
          }
          onMove={(offset) => move(index, offset)}
          onRemove={() => save(stats.filter((other) => other.id !== stat.id))}
        />
      ))}
      {stats.length < MAX_STATS && (
        <Box display="flex">
          <ButtonWithLink
            id="e2e-impact-stats-add-stat"
            buttonStyle="text"
            icon="plus-circle"
            onClick={add}
          >
            {formatMessage(messages.addStat)}
          </ButtonWithLink>
        </Box>
      )}
      {stats.some((stat) => stat.source === 'live') && (
        <Text m="0" fontSize="s" color="textSecondary">
          {formatMessage(messages.liveHint)}
        </Text>
      )}
    </Box>
  );
};

export default StatsSetting;
