import React, { useId, useState } from 'react';

import Disclosure from 'design-system/Disclosure';
import { FieldError } from 'design-system/Field';
import Text from 'design-system/Text';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import projectPageMessages from 'containers/Admin/projects/project/projectPage/messages';

import DesignSystemPicker from 'components/admin/DatePickers/DatePhasePicker/DesignSystemPicker';

import { useIntl } from 'utils/cl-intl';
import { convertToTimeZoneISO, getDateInTimezone } from 'utils/dateUtils';

import styles from './DesignSystemMovePhaseModal.module.css';
import usePhaseDateErrorText from './usePhaseDateErrorText';
import { PlacementDates } from './usePhasePlacementMove';
import { PhaseDateError } from './utils';

interface Props {
  phase: IPhaseData;
  defaultOpen: boolean;
  errors: PhaseDateError[];
  onChange: (dates: PlacementDates) => void;
}

const DesignSystemMovePhaseDateRow = ({
  phase,
  defaultOpen,
  errors,
  onChange,
}: Props) => {
  const [open, setOpen] = useState(defaultOpen);
  const errorId = useId();
  const { data: configuration } = useAppConfiguration();
  const timeZone = configuration?.data.attributes.settings.core.timezone;
  const { formatMessage, formatDate } = useIntl();
  const localize = useLocalize();

  const title = localize(phase.attributes.title_multiloc);
  const { start_at, end_at } = phase.attributes;
  const longDate = (date: string) =>
    formatDate(date, { dateStyle: 'long', timeZone });
  const dates = end_at
    ? formatMessage(projectPageMessages.phaseDateRange, {
        startDate: longDate(start_at),
        endDate: longDate(end_at),
      })
    : formatMessage(projectPageMessages.phaseOpenEnded, {
        startDate: longDate(start_at),
      });
  // The boundary keeps its time: a phase ending on a day runs until its end,
  // so "on or after" the day alone would still overlap.
  const errorText = usePhaseDateErrorText(phase, (date: string) =>
    formatDate(date, { dateStyle: 'long', timeStyle: 'short', timeZone })
  );
  const hasErrors = errors.length > 0;
  // A closed row shows its conflict in red dates; its messages show once open.
  const errorsShown = open && hasErrors;

  return (
    <div className={styles.dateRow}>
      <Disclosure
        title={title}
        summary={
          <Text
            as="span"
            variant="small"
            tone={hasErrors ? 'danger' : 'secondary'}
          >
            {dates}
          </Text>
        }
        isExpanded={open}
        onExpandedChange={setOpen}
      >
        <DesignSystemPicker
          label={title}
          aria-describedby={errorsShown ? errorId : undefined}
          isInvalid={hasErrors}
          selectedRange={{
            from: getDateInTimezone(start_at, timeZone),
            to: getDateInTimezone(end_at, timeZone),
          }}
          disabledRanges={[]}
          defaultMonth={getDateInTimezone(start_at, timeZone)}
          onUpdateRange={({ from, to }) => {
            const start = convertToTimeZoneISO(from, timeZone);
            if (!start) return;

            onChange({
              start_at: start,
              end_at: to ? convertToTimeZoneISO(to, timeZone) : null,
            });
          }}
        />
      </Disclosure>
      {errorsShown && (
        <div id={errorId}>
          {errors.map((error) => (
            <FieldError
              key={
                'phase' in error
                  ? `${error.type}-${error.phase.id}`
                  : error.type
              }
            >
              {errorText(error)}
            </FieldError>
          ))}
        </div>
      )}
    </div>
  );
};

export default DesignSystemMovePhaseDateRow;
