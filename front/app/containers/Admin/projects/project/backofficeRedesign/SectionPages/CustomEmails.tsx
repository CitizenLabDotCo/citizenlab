import React from 'react';

import moment from 'moment-timezone';

import Button from 'design-system/Button';
import EmptyState from 'design-system/EmptyState';
import Link from 'design-system/Link';
import Pagination from 'design-system/Pagination';
import StatusBadge from 'design-system/StatusBadge';
import Text from 'design-system/Text';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { IEmailCampaignData } from 'api/campaigns/email/types';
import useEmailCampaigns from 'api/campaigns/email/useEmailCampaigns';
import { isEmailCampaignDraft } from 'api/campaigns/email/util';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useInfinitePagination from 'hooks/useInfinitePagination';
import useLocalize from 'hooks/useLocalize';

import messagingMessages from 'containers/Admin/projects/project/messaging/messages';

import emailMessages from 'components/admin/Email/messages';

import { useIntl } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import messages from './messages';
import styles from './SectionPages.module.css';

interface Props {
  projectId: string;
}

const CampaignRow = ({
  campaign,
  projectId,
}: {
  campaign: IEmailCampaignData;
  projectId: string;
}) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: tenant } = useAppConfiguration();
  // Open rates mean little when the emails go out through another server.
  const isCustomSmtp = useFeatureFlag({ name: 'custom_smtp' });
  const timeZone = tenant?.data.attributes.settings.core.timezone || 'UTC';

  const { scheduled_at, updated_at, delivery_stats, deliveries_count } =
    campaign.attributes;
  const isDraft = isEmailCampaignDraft(campaign);
  const isSent = !isDraft && !scheduled_at;
  const href = `/admin/projects/${projectId}/messaging/${campaign.id}`;
  const format = (date: string) => moment(date).tz(timeZone).format('LLL');
  const openedPercent = Math.round(
    ((delivery_stats?.opened || 0) / (delivery_stats?.total || 1)) * 100
  );

  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <Link href={href}>
          {localize(campaign.attributes.subject_multiloc)}
        </Link>
        <div className={styles.meta}>
          <StatusBadge status={isSent ? 'published' : 'draft'}>
            {formatMessage(
              isSent
                ? emailMessages.sent
                : scheduled_at
                ? emailMessages.scheduled
                : emailMessages.draft
            )}
          </StatusBadge>
          {scheduled_at && !isSent && (
            <Text variant="small" tone="secondary">
              {format(scheduled_at)}
            </Text>
          )}
          {isSent && (
            <Text variant="small" tone="secondary">
              {[
                formatMessage(messages.sentTo, { count: deliveries_count }),
                // The old list shows this date too: campaigns keep no sent date.
                format(updated_at),
                ...(isCustomSmtp
                  ? []
                  : [
                      formatMessage(messages.openedShare, {
                        percent: openedPercent,
                      }),
                    ]),
              ].join(' · ')}
            </Text>
          )}
        </div>
      </div>
      <Button
        variant="secondary"
        size={32}
        icon={isSent ? 'eye-16' : 'square-pen-16'}
        href={href}
      >
        {formatMessage(
          isSent ? emailMessages.statsButton : emailMessages.manageButtonLabel
        )}
      </Button>
    </li>
  );
};

// The project's custom emails in the new back office: the same campaigns,
// links and paging as the old page.
const CustomEmails = ({ projectId }: Props) => {
  const { formatMessage } = useIntl();
  const { data: campaigns, fetchNextPage } = useEmailCampaigns({
    context: { projectId },
    pageSize: 10,
    manual: true,
  });
  const { currentPage, goToPage } = useInfinitePagination({
    pages: campaigns?.pages,
    fetchNextPage,
  });

  const page = campaigns?.pages[currentPage - 1];
  if (!page) return null;

  const lastPage = getPageNumberFromUrl(campaigns.pages[0].links.last) || 1;
  const createButton = (
    <Button
      variant="primary"
      icon="plus-16"
      href={`/admin/projects/${projectId}/messaging/new`}
    >
      {formatMessage(messagingMessages.addCampaignButton)}
    </Button>
  );

  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <Text as="h2" variant="title">
              {formatMessage(messagingMessages.customEmails)}
            </Text>
            <Text tone="secondary">
              {formatMessage(messagingMessages.customEmailsDescription)}
            </Text>
          </div>
          {createButton}
        </div>

        {page.data.length === 0 ? (
          <EmptyState context="panel" illustration="large">
            <Text variant="uiStrong">
              {formatMessage(messagingMessages.noCampaignsHeader)}
            </Text>
            <Text tone="secondary">
              {formatMessage(messagingMessages.noCampaignsDescription)}
            </Text>
          </EmptyState>
        ) : (
          <ul className={styles.rows}>
            {page.data.map((campaign) => (
              <CampaignRow
                key={campaign.id}
                campaign={campaign}
                projectId={projectId}
              />
            ))}
          </ul>
        )}

        {lastPage > 1 && (
          <div className={styles.pagination}>
            <Pagination
              page={currentPage}
              pageCount={lastPage}
              onChange={goToPage}
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default CustomEmails;
