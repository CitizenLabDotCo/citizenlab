import React from 'react';

import {
  Box,
  colors,
  IconButton,
  Input,
  Radio,
  Select,
  Text,
} from '@citizenlab/cl2-component-library';
import { Multiloc } from 'typings';

import useLocalize from 'hooks/useLocalize';

import InputMultilocWithLocaleSwitcher from 'components/UI/InputMultilocWithLocaleSwitcher';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';

import {
  FIGURE_LABELS,
  isOfferedFor,
  isStatusCode,
  LIVE_FIGURES,
} from '../figures';
import messages from '../messages';
import { LiveFigure, LiveStat, ScopeType, Stat, StatusCode } from '../types';

import { nextLabel } from './labels';
import TypedNumberSetting from './TypedNumberSetting';

interface Props {
  stat: Stat;
  index: number;
  count: number;
  scopeType: ScopeType;
  statusTitles: Partial<Record<StatusCode, Multiloc>>;
  defaultLabel: (stat: LiveStat) => Multiloc | undefined;
  onChange: (stat: Stat) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

const StatSetting = ({
  stat,
  index,
  count,
  scopeType,
  statusTitles,
  defaultLabel,
  onChange,
  onMove,
  onRemove,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const number = index + 1;
  const statusCodes = Object.keys(statusTitles).filter(isStatusCode);

  // The label follows a new figure or status unless the admin wrote their own.
  const toLive = (live: LiveStat) => {
    const previous = stat.source === 'live' ? defaultLabel(stat) : undefined;
    const next = defaultLabel(live);
    onChange({
      ...live,
      labelMultiloc: next
        ? nextLabel(stat.labelMultiloc, previous, next)
        : stat.labelMultiloc,
    });
  };

  const texts = {
    id: stat.id,
    labelMultiloc: stat.labelMultiloc,
    sublineMultiloc: stat.sublineMultiloc,
    suffix: stat.suffix,
  };

  const pickFigure = (figure: LiveFigure) => {
    if (figure !== 'inputs_by_status') {
      toLive({ ...texts, source: 'live', figure });
      return;
    }
    const statusCode = statusCodes.at(0);
    if (!statusCode) return;
    toLive({ ...texts, source: 'live', figure, statusCode });
  };

  // A stored figure stays listed when the scope no longer counts it, so it can be read and
  // changed; the warning below says visitors do not see it.
  const figureOptions = LIVE_FIGURES.filter(
    (figure) =>
      isOfferedFor(figure, scopeType) ||
      (stat.source === 'live' && stat.figure === figure)
  ).map((figure) => ({
    value: figure,
    label: formatMessage(FIGURE_LABELS[figure]),
  }));

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap="12px"
      p="16px"
      border={`1px solid ${colors.divider}`}
      borderRadius="3px"
      data-cy="e2e-impact-stats-stat-setting"
    >
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Text m="0" fontWeight="bold">
          {formatMessage(messages.statNumber, { number })}
        </Text>
        <Box display="flex" gap="4px">
          <IconButton
            iconName="chevron-up"
            a11y_buttonActionMessage={formatMessage(messages.moveUp, {
              number,
            })}
            onClick={() => onMove(-1)}
            disabled={index === 0}
            iconColor={colors.textSecondary}
            iconColorOnHover={colors.black}
          />
          <IconButton
            iconName="chevron-down"
            a11y_buttonActionMessage={formatMessage(messages.moveDown, {
              number,
            })}
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            iconColor={colors.textSecondary}
            iconColorOnHover={colors.black}
          />
          <IconButton
            iconName="delete"
            a11y_buttonActionMessage={formatMessage(messages.removeStat, {
              number,
            })}
            onClick={onRemove}
            disabled={count === 1}
            iconColor={colors.textSecondary}
            iconColorOnHover={colors.red600}
          />
        </Box>
      </Box>

      <Box>
        <Radio
          onChange={() => {
            if (stat.source !== 'live') pickFigure('participants');
          }}
          currentValue={stat.source}
          id={`impact-stats-${stat.id}-live`}
          name={`impact-stats-${stat.id}-source`}
          value="live"
          label={formatMessage(messages.liveSource)}
        />
        <Radio
          onChange={() => {
            if (stat.source !== 'typed') {
              onChange({ ...texts, source: 'typed', value: 0 });
            }
          }}
          currentValue={stat.source}
          id={`impact-stats-${stat.id}-typed`}
          name={`impact-stats-${stat.id}-source`}
          value="typed"
          label={formatMessage(messages.typedSource)}
        />
      </Box>

      {stat.source === 'live' && (
        <>
          <Select
            id={`impact-stats-${stat.id}-figure`}
            label={formatMessage(messages.figure)}
            value={stat.figure}
            options={figureOptions}
            onChange={(option) => {
              const figure = LIVE_FIGURES.find((live) => live === option.value);
              if (figure) pickFigure(figure);
            }}
          />
          {!isOfferedFor(stat.figure, scopeType) && (
            <Warning>{formatMessage(messages.notOffered)}</Warning>
          )}
          {stat.figure === 'inputs_by_status' && (
            <Select
              id={`impact-stats-${stat.id}-status`}
              label={formatMessage(messages.status)}
              value={stat.statusCode}
              // A status the platform deleted stays listed, so the select shows what is stored.
              options={(statusCodes.includes(stat.statusCode)
                ? statusCodes
                : [stat.statusCode, ...statusCodes]
              ).map((code) => ({
                value: code,
                label: localize(statusTitles[code]) || code,
              }))}
              onChange={(option) => {
                if (isStatusCode(option.value)) {
                  toLive({ ...stat, statusCode: option.value });
                }
              }}
            />
          )}
        </>
      )}

      {stat.source === 'typed' && (
        <TypedNumberSetting
          id={`impact-stats-${stat.id}-number`}
          value={stat.value}
          onChange={(value) => onChange({ ...stat, value })}
        />
      )}

      <Input
        id={`impact-stats-${stat.id}-suffix`}
        type="text"
        label={formatMessage(messages.suffix)}
        labelTooltipText={formatMessage(messages.suffixHint)}
        value={stat.suffix ?? ''}
        onChange={(suffix) =>
          onChange({ ...stat, suffix: suffix === '' ? undefined : suffix })
        }
      />
      <InputMultilocWithLocaleSwitcher
        id={`impact-stats-${stat.id}-label`}
        type="text"
        label={formatMessage(messages.label)}
        valueMultiloc={stat.labelMultiloc}
        onChange={(labelMultiloc) => onChange({ ...stat, labelMultiloc })}
      />
      <InputMultilocWithLocaleSwitcher
        id={`impact-stats-${stat.id}-subline`}
        type="text"
        label={formatMessage(messages.subline)}
        valueMultiloc={stat.sublineMultiloc}
        onChange={(sublineMultiloc) => onChange({ ...stat, sublineMultiloc })}
      />
    </Box>
  );
};

export default StatSetting;
