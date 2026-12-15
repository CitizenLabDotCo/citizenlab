import React from 'react';

import {
  Icon,
  Box,
  Title,
  Text,
  colors,
} from '@citizenlab/cl2-component-library';

import useEmailCampaigns from 'api/campaigns/email/useEmailCampaigns';
import { isEmailCampaignDraft } from 'api/campaigns/email/util';

import useInfinitePagination from 'hooks/useInfinitePagination';
import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import RedesignedCustomEmails from 'containers/Admin/projects/project/backofficeRedesign/SectionPages/CustomEmails';

import DraftCampaignRow from 'components/admin/Email/DraftCampaignRow';
import SentCampaignRow from 'components/admin/Email/SentCampaignRow';
import { ButtonWrapper } from 'components/admin/PageWrapper';
import { List } from 'components/admin/ResourceList';
import Pagination from 'components/Pagination';

import { FormattedMessage } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';
import { useParams } from 'utils/router';

import messages from '../messages';

import NewCampaignButton from './NewCampaignButton';

const LegacyCustomEmails = () => {
  const { projectId } = useParams({ strict: false }) as { projectId: string };
  const { data: campaigns, fetchNextPage } = useEmailCampaigns({
    context: { projectId },
    pageSize: 10,
    manual: true,
  });
  const { currentPage, goToPage } = useInfinitePagination({
    pages: campaigns?.pages,
    fetchNextPage,
  });

  const campaignsList = campaigns?.pages[currentPage - 1];

  if (!campaignsList) return null;

  // TODO: Fix this the next time the file is edited.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  const lastPage = getPageNumberFromUrl(campaigns?.pages[0].links.last) || 1;

  if (campaignsList.data.length === 0) {
    return (
      <Box p="44px">
        <Box background={colors.white} p="40px">
          <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            padding="80px 0 100px"
          >
            <Icon name="email-2" width="80px" height="80px" />
            <Title fontSize="xl" marginBottom="10px" color="primary">
              <FormattedMessage {...messages.noCampaignsHeader} />
            </Title>
            <Text color="textSecondary" mb="30px" maxWidth="450px">
              <FormattedMessage {...messages.noCampaignsDescription} />
            </Text>
            <NewCampaignButton />
          </Box>
        </Box>
      </Box>
    );
  } else {
    return (
      <Box p="44px">
        <Box
          mb="28px"
          display="flex"
          w="100%"
          justifyContent="space-between"
          pb="28px"
        >
          <Box>
            <Title color="primary">
              <FormattedMessage {...messages.customEmails} />
            </Title>
            <Text color="coolGrey600">
              <FormattedMessage {...messages.customEmailsDescription} />
            </Text>
          </Box>
          <ButtonWrapper>
            <NewCampaignButton />
          </ButtonWrapper>
        </Box>

        <Box background={colors.white} p="40px">
          <List key={campaignsList.data.map((c) => c.id).join()}>
            {campaignsList.data.map((campaign) =>
              isEmailCampaignDraft(campaign) ||
              campaign.attributes.scheduled_at ? (
                <DraftCampaignRow
                  key={campaign.id}
                  campaign={campaign}
                  context="project"
                />
              ) : (
                <SentCampaignRow
                  key={campaign.id}
                  campaign={campaign}
                  context="project"
                />
              )
            )}
          </List>
          {lastPage > 1 && (
            <Box pb="42px" pt="5px">
              <Pagination
                currentPage={currentPage}
                totalPages={lastPage}
                loadPage={goToPage}
              />
            </Box>
          )}
        </Box>
      </Box>
    );
  }
};

const CustomEmails = () => {
  const { projectId } = useParams({ strict: false }) as { projectId: string };
  const redesigned = useProjectBackofficeRedesign();

  return redesigned ? (
    <RedesignedCustomEmails projectId={projectId} />
  ) : (
    <LegacyCustomEmails />
  );
};

export default CustomEmails;
