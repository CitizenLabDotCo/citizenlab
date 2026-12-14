import React from 'react';

import Button from 'design-system/Button';
import EmptyState from 'design-system/EmptyState';
import Pagination from 'design-system/Pagination';
import Text from 'design-system/Text';

import useEmailCampaigns from 'api/campaigns/email/useEmailCampaigns';

import useInfinitePagination from 'hooks/useInfinitePagination';

import messagingMessages from 'containers/Admin/projects/project/messaging/messages';

import { useIntl } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import CampaignRow from './CampaignRow';
import styles from './SectionPages.module.css';

interface Props {
  projectId: string;
}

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
