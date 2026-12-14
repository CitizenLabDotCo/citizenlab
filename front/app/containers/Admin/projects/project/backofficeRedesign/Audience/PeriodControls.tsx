import React from 'react';

import DatePicker from 'design-system/DatePicker';
import { parseDate } from 'design-system/dates';
import ToggleButton from 'design-system/ToggleButton';
import ToggleButtonGroup from 'design-system/ToggleButtonGroup';

import phaseSetupMessages from 'containers/Admin/projects/project/phaseSetup/messages';

import { IResolution } from 'components/admin/ResolutionControl';
import resolutionMessages from 'components/admin/ResolutionControl/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './Audience.module.css';
import messages from './messages';

const RESOLUTIONS: IResolution[] = ['day', 'week', 'month'];
const isResolution = (key: unknown): key is IResolution =>
  RESOLUTIONS.some((resolution) => resolution === key);

const RESOLUTION_LABELS = {
  day: resolutionMessages.resolutionday,
  week: resolutionMessages.resolutionweek,
  month: resolutionMessages.resolutionmonth,
};

interface Props {
  // Dates as YYYY-MM-DD.
  startAt?: string;
  endAt?: string;
  onStartAtChange: (date?: string) => void;
  onEndAtChange: (date?: string) => void;
  resolution?: IResolution;
  onResolutionChange?: (resolution: IResolution) => void;
}

// The period the Audience charts cover, and, where a chart has one, its
// resolution.
const PeriodControls = ({
  startAt,
  endAt,
  onStartAtChange,
  onEndAtChange,
  resolution,
  onResolutionChange,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <div className={styles.period}>
      <DatePicker
        label={formatMessage(phaseSetupMessages.startDate)}
        value={startAt ? parseDate(startAt.slice(0, 10)) : null}
        onChange={(date) => onStartAtChange(date?.toString())}
      />
      <DatePicker
        label={formatMessage(phaseSetupMessages.endDate)}
        value={endAt ? parseDate(endAt.slice(0, 10)) : null}
        onChange={(date) => onEndAtChange(date?.toString())}
      />
      {resolution && onResolutionChange && (
        <div className={styles.resolution}>
          <ToggleButtonGroup
            aria-label={formatMessage(messages.resolution)}
            selectedKeys={[resolution]}
            onSelectionChange={(keys) => {
              const [key] = [...keys];
              if (isResolution(key)) onResolutionChange(key);
            }}
          >
            {RESOLUTIONS.map((key) => (
              <ToggleButton key={key} id={key}>
                {formatMessage(RESOLUTION_LABELS[key])}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>
      )}
    </div>
  );
};

export default PeriodControls;
