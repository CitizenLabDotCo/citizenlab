import React, { useState } from 'react';

import saveAs from 'file-saver';
import moment from 'moment';

import AlertDialog from 'design-system/AlertDialog';
import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import Link from 'design-system/Link';
import Text from 'design-system/Text';

import { IEventData } from 'api/events/types';
import useDeleteEvent from 'api/events/useDeleteEvent';
import useEvents from 'api/events/useEvents';
import { exportEventAttendees } from 'api/events/util';

import useLocalize from 'hooks/useLocalize';

import messages from 'containers/Admin/projects/project/events/messages';

import attendanceMessages from 'components/admin/EventAttendance/messages';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { requestBlob } from 'utils/requestBlob';

import styles from './SectionPages.module.css';

const XLSX =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

interface Props {
  projectId: string;
}

// The project's events list in the new back office: the same events and
// actions as the old page.
const ProjectEvents = ({ projectId }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const [eventToDelete, setEventToDelete] = useState<IEventData | null>(null);
  const { data: events } = useEvents({
    projectIds: [projectId],
    pageSize: 1000,
    sort: 'start_at',
  });
  const { mutate: deleteEvent, isPending: isDeleting } = useDeleteEvent();

  const exportRegistrants = async (event: IEventData) => {
    try {
      const blob = await requestBlob(exportEventAttendees(event.id), XLSX);
      saveAs(
        blob,
        `attendees-export-for-${localize(event.attributes.title_multiloc)}.xlsx`
      );
    } catch {
      // Same as the old page: a failed export leaves the page as it is.
    }
  };

  const eventsBase = `/admin/projects/${projectId}/events`;

  return (
    <div className={styles.page}>
      <section className={`${styles.card} e2e-projects-events`}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <Text as="h2" variant="title">
              {formatMessage(messages.titleEvents)}
            </Text>
            <Text tone="secondary">
              {formatMessage(messages.subtitleEvents)}
            </Text>
          </div>
          <Button variant="primary" icon="plus-16" href={`${eventsBase}/new`}>
            {formatMessage(messages.addEventButton)}
          </Button>
        </div>

        <Banner tone="info">
          <FormattedMessage
            {...attendanceMessages.eventAttendanceExportText}
            values={{
              userTabLink: (
                <Link
                  href={formatMessage(attendanceMessages.usersTabLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {formatMessage(attendanceMessages.usersTabLinkText)}
                </Link>
              ),
              supportArticleLink: (
                <Link
                  href={formatMessage(
                    attendanceMessages.attendanceSupportArticleLink2
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {formatMessage(
                    attendanceMessages.attendanceSupportArticleLinkText
                  )}
                </Link>
              ),
            }}
          />
        </Banner>

        {events && events.data.length > 0 && (
          <ul className={styles.rows}>
            {events.data.map((event) => {
              const { attendees_count, address_1, start_at, end_at } =
                event.attributes;
              const title = localize(event.attributes.title_multiloc);

              return (
                <li key={event.id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <Link href={`${eventsBase}/${event.id}`}>{title}</Link>
                    {address_1 && (
                      <Text variant="small" tone="secondary">
                        {address_1}
                      </Text>
                    )}
                    <Text variant="small" tone="secondary">
                      {moment(start_at).format('LLL')} →{' '}
                      {moment(end_at).format('LLL')}
                    </Text>
                  </div>
                  <Text variant="ui" className={styles.count}>
                    <strong>{attendees_count}</strong>{' '}
                    {formatMessage(
                      attendees_count === 1
                        ? messages.registrant
                        : messages.registrants
                    )}
                  </Text>
                  <div className={styles.actions}>
                    <Button
                      variant="quietDanger"
                      size={32}
                      icon="trash-2-16"
                      onPress={() => setEventToDelete(event)}
                    >
                      {formatMessage(messages.deleteButtonLabel)}
                    </Button>
                    <Button
                      variant="secondary"
                      size={32}
                      icon="download-16"
                      onPress={() => exportRegistrants(event)}
                    >
                      {formatMessage(messages.exportRegistrants)}
                    </Button>
                    <Button
                      variant="secondary"
                      size={32}
                      icon="square-pen-16"
                      href={`${eventsBase}/${event.id}`}
                    >
                      {formatMessage(messages.editButtonLabel)}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AlertDialog
        title={formatMessage(messages.deleteButtonLabel)}
        confirmLabel={formatMessage(messages.deleteButtonLabel)}
        isOpen={!!eventToDelete}
        isPending={isDeleting}
        onOpenChange={(isOpen) => !isOpen && setEventToDelete(null)}
        onConfirm={() => {
          if (!eventToDelete) return;
          deleteEvent(eventToDelete.id, {
            onSuccess: () => setEventToDelete(null),
          });
        }}
      >
        {formatMessage(messages.deleteConfirmationModal)}
      </AlertDialog>
    </div>
  );
};

export default ProjectEvents;
