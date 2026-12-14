import React from 'react';

import {
  Box,
  Title,
  Icon,
  Text,
  colors,
  IconNames,
  Tooltip,
} from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useProjectReview from 'api/project_reviews/useProjectReview';
import useProjectById from 'api/projects/useProjectById';
import useUserById from 'api/users/useUserById';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import NavigationTabs from 'components/admin/NavigationTabs';
import { createHighlighterLink } from 'components/Highlighter';
import ButtonWithLink from 'components/UI/ButtonWithLink';

import { FormattedMessage, MessageDescriptor, useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { getFullName } from 'utils/textUtils';

import FolderProjectDropdown from './FolderProjectDropdown';
import GenerateReportButton from './GenerateReportButton';
import messages from './messages';
import PublicationButtons from './PublicationButtons';
import PublicationStatus from './PublicationStatus';
import ShareLink from './ShareLink';
import SpaceName from './SpaceName';

const StyledTitle = styled(Title)`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  -webkit-line-clamp: 2;
`;

interface Props {
  projectId: string;
}

export const fragmentId = 'title-multiloc';
const ProjectHeader = ({ projectId }: Props) => {
  const { data: project } = useProjectById(projectId);
  const { data: projectReview } = useProjectReview(projectId);
  const { data: approver } = useUserById(
    projectReview?.data.relationships.reviewer?.data?.id
  );

  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const spacesEnabled = useFeatureFlag({ name: 'spaces' });

  if (!project) return null;

  const folderId = project.data.attributes.folder_id;
  const spaceId = project.data.attributes.space_id;

  let visibilityMessage: MessageDescriptor = messages.everyone;
  let visibilityIcon: IconNames = 'lock';
  switch (project.data.attributes.visible_to) {
    case 'public':
      visibilityMessage = messages.everyone;
      visibilityIcon = 'unlock';
      break;
    case 'groups':
      visibilityMessage = messages.groups;
      break;
    case 'admins':
      visibilityMessage = messages.adminsOnly;
      break;
  }

  const { listed } = project.data.attributes;

  return (
    <NavigationTabs position="relative" paddingLeft="24px" zIndex={1001}>
      <Box
        display="flex"
        flexDirection="column"
        width="100%"
        pr="24px"
        py="16px"
      >
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="flex-start"
          gap="16px"
        >
          <Box
            display="flex"
            flexDirection="column"
            alignItems="flex-start"
            mb="8px"
            maxWidth="600px"
          >
            <Link
              to={createHighlighterLink(
                `/admin/projects/${project.data.id}/general#${fragmentId}`
              )}
              data-cy="e2e-project-title-preview-link-to-settings"
            >
              <StyledTitle color="primary" variant="h4" mt="0" mb="4px">
                {localize(project.data.attributes.title_multiloc)}
              </StyledTitle>
            </Link>
          </Box>
          <Box
            display="flex"
            gap="8px"
            className="intercom-projects-project-header-buttons"
          >
            <ButtonWithLink
              to="/projects/$slug"
              params={{ slug: project.data.attributes.slug }}
              buttonStyle="secondary-outlined"
              icon="eye"
              size="s"
              padding="4px 8px"
              id="e2e-view-project"
              className="intercom-product-tour-project-view-link"
            />
            <GenerateReportButton
              key={project.data.id}
              projectId={project.data.id}
              reportId={project.data.relationships.report?.data?.id}
            />
            <ShareLink
              projectId={project.data.id}
              projectSlug={project.data.attributes.slug}
              token={project.data.attributes.preview_token}
              className="intercom-product-tour-project-sharing-dropdown"
            />
            <PublicationButtons project={project.data} />
          </Box>
        </Box>
        <Box display="flex" gap="8px">
          <ButtonWithLink
            to="/admin/projects/$projectId/general/access-rights"
            params={{ projectId: project.data.id }}
            buttonStyle="text"
            size="s"
            padding="0px"
          >
            <Box display="flex" alignItems="center" gap="4px">
              <Icon
                name={visibilityIcon}
                fill={colors.coolGrey600}
                width="16px"
              />
              <Text color="coolGrey600" fontSize="s" m="0px">
                {formatMessage(visibilityMessage)}
              </Text>
            </Box>
          </ButtonWithLink>
          <Text color="coolGrey600" fontSize="s" mb="0px" mt="2px">
            ·
          </Text>
          <ButtonWithLink
            to="/admin/projects/$projectId/general/access-rights"
            params={{ projectId: project.data.id }}
            buttonStyle="text"
            size="s"
            padding="0px"
          >
            <Box display="flex" alignItems="center" gap="4px">
              <Icon
                name={listed ? 'eye' : 'eye-off'}
                fill={colors.coolGrey600}
                width="16px"
              />
              <Text color="coolGrey600" fontSize="s" m="0px">
                {listed
                  ? formatMessage(messages.public)
                  : formatMessage(messages.hidden)}
              </Text>
            </Box>
          </ButtonWithLink>
          <Text color="coolGrey600" fontSize="s" mb="0px" mt="2px">
            ·
          </Text>
          <Tooltip
            theme="dark"
            maxWidth={280}
            placement="bottom"
            content={
              <Box p="8px">
                <FormattedMessage {...messages.participantsInfoTitle} />
                <ul
                  style={{
                    margin: '0',
                    marginBottom: '8px',
                    listStyleType: 'disc',
                  }}
                >
                  <li>
                    <FormattedMessage {...messages.users} />
                  </li>
                  <li>
                    <FormattedMessage {...messages.registrants} />
                  </li>
                </ul>

                <FormattedMessage
                  {...messages.participantsExclusionTitle}
                  values={{ b: (chunks) => <b>{chunks}</b> }}
                />
                <ul
                  style={{
                    margin: '0',
                    marginBottom: '8px',
                    listStyleType: 'disc',
                  }}
                >
                  <li>
                    <FormattedMessage {...messages.followers} />
                  </li>
                  <li>
                    <FormattedMessage {...messages.embeddedMethods} />
                  </li>
                  <li>
                    <FormattedMessage {...messages.offlineVoters} />
                  </li>
                </ul>

                <FormattedMessage {...messages.note} />
              </Box>
            }
          >
            <Box display="flex" alignItems="center" gap="4px">
              <Icon name="user" fill={colors.coolGrey600} width="16px" />
              <Text color="coolGrey600" fontSize="s" m="0px">
                {formatMessage(messages.participants, {
                  participantsCount: project.data.attributes.participants_count,
                })}
              </Text>
            </Box>
          </Tooltip>
          {typeof spaceId === 'string' && spacesEnabled && (
            <>
              <Text color="coolGrey600" fontSize="s" mb="0px" mt="2px">
                ·
              </Text>
              <SpaceName spaceId={spaceId} />
            </>
          )}
          {typeof folderId === 'string' && (
            <>
              <Text color="coolGrey600" fontSize="s" mb="0px" mt="2px">
                ·
              </Text>
              <FolderProjectDropdown folderId={folderId} />
            </>
          )}
          {approver && (
            <>
              <Text color="coolGrey600" fontSize="s" mb="0px" mt="2px">
                ·
              </Text>
              <Box display="flex" alignItems="center" gap="4px">
                <Icon name="check-circle" fill={colors.green500} width="16px" />
                <Text color="coolGrey600" fontSize="s" m="0px">
                  {formatMessage(messages.approvedBy, {
                    name: getFullName(approver.data),
                  })}
                </Text>
              </Box>
            </>
          )}
          <Text color="coolGrey600" fontSize="s" mb="0px" mt="2px">
            ·
          </Text>
          <PublicationStatus project={project.data} />
        </Box>
      </Box>
    </NavigationTabs>
  );
};

export default ProjectHeader;
