import React, { useState } from 'react';

import Button from 'design-system/Button';
import DatePicker from 'design-system/DatePicker';
import {
  CalendarDate,
  CalendarDateTime,
  getLocalTimeZone,
  now,
  parseAbsolute,
  Time,
  toCalendarDate,
  toTime,
  toZoned,
} from 'design-system/dates';
import Modal from 'design-system/Modal';
import Text from 'design-system/Text';
import TimeField from 'design-system/TimeField';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { IProjectData } from 'api/projects/types';
import useUpdateProject from 'api/projects/useUpdateProject';

import tracks from 'containers/Admin/projects/project/projectHeader/PublicationButtons/tracks';

import { trackEventByName } from 'utils/analytics';
import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './ScheduleModal.module.css';
import 'design-system/tokens.css';

// The wall-clock time in the platform's time zone that the modal starts on:
// the saved schedule, or else the next full hour.
const startingPoint = (timeZone: string, scheduledAt?: string | null) => {
  if (scheduledAt) return parseAbsolute(scheduledAt, timeZone);

  return now(timeZone)
    .set({ minute: 0, second: 0, millisecond: 0 })
    .add({ hours: 1 });
};

// "GMT+1" for the platform's time zone, shown only when it differs from the
// admin's own, so the time they pick is not read in the wrong zone.
const offsetLabel = (timeZone: string) => {
  const format = (zone: string) =>
    new Intl.DateTimeFormat('en', {
      timeZone: zone,
      timeZoneName: 'shortOffset',
    })
      .formatToParts(new Date())
      .find(({ type }) => type === 'timeZoneName')?.value;

  const offset = format(timeZone);
  return offset !== format(getLocalTimeZone()) ? offset : undefined;
};

interface Props {
  project: IProjectData;
  onClose: () => void;
}

// Asks only when to publish: who can find and open the project, and the
// publication email, are set in the Publish popover.
const ScheduleModal = ({ project, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const { data: appConfiguration } = useAppConfiguration();
  const timeZone =
    appConfiguration?.data.attributes.settings.core.timezone ??
    getLocalTimeZone();
  const { scheduled_at } = project.attributes;

  const { mutate: updateProject, isPending } = useUpdateProject();
  const { mutate: cancelSchedule, isPending: isCancelling } =
    useUpdateProject();

  const [date, setDate] = useState<CalendarDate | null>(() =>
    toCalendarDate(startingPoint(timeZone, scheduled_at))
  );
  const [time, setTime] = useState<Time | null>(() =>
    toTime(startingPoint(timeZone, scheduled_at))
  );

  const scheduledAt =
    date && time
      ? toZoned(
          new CalendarDateTime(
            date.year,
            date.month,
            date.day,
            time.hour,
            time.minute
          ),
          timeZone
        )
      : null;
  const inPast = !!scheduledAt && scheduledAt.compare(now(timeZone)) <= 0;

  const schedule = () => {
    if (!scheduledAt || inPast) return;

    trackEventByName(tracks.projectScheduled);
    updateProject(
      {
        projectId: project.id,
        admin_publication_attributes: {
          scheduled_at: scheduledAt.toAbsoluteString(),
          scheduled_status: 'published',
        },
      },
      { onSuccess: onClose }
    );
  };

  const unschedule = () => {
    trackEventByName(tracks.scheduleCancelled);
    cancelSchedule(
      {
        projectId: project.id,
        admin_publication_attributes: {
          scheduled_at: null,
          scheduled_status: null,
        },
      },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal
      size={440}
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={formatMessage(messages.publishSchedule)}
      leadingAction={
        scheduled_at ? (
          <Button
            variant="quiet"
            size={32}
            onPress={unschedule}
            isPending={isCancelling}
            isDisabled={isPending}
          >
            {formatMessage(messages.scheduleCancel)}
          </Button>
        ) : undefined
      }
      secondaryAction={{
        label: formatMessage(messages.publishCancel),
        isDisabled: isPending || isCancelling,
      }}
      primaryAction={{
        label: formatMessage(messages.publishSchedule),
        onPress: schedule,
        isPending,
        isDisabled: !scheduledAt || isCancelling,
        disabledReason: inPast
          ? formatMessage(messages.scheduleInPast)
          : undefined,
        id: 'e2e-schedule-launch-submit',
      }}
    >
      <div className={styles.when}>
        <Text variant="ui" tone="secondary">
          {formatMessage(messages.scheduleWhen)}
        </Text>
        <div className={styles.fields}>
          <div className={styles.date}>
            <DatePicker
              label={formatMessage(messages.scheduleDate)}
              value={date}
              onChange={setDate}
            />
          </div>
          <div className={styles.time}>
            <TimeField
              label={formatMessage(messages.scheduleTime)}
              value={time}
              onChange={setTime}
              description={offsetLabel(timeZone)}
              isInvalid={inPast}
              errorMessage={
                inPast ? formatMessage(messages.scheduleInPast) : undefined
              }
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ScheduleModal;
