import React, { ReactNode, useState } from 'react';

import Banner from 'design-system/Banner';
import Tabs, { Tab, TabList } from 'design-system/Tabs';

import useIdeaById from 'api/ideas/useIdeaById';

import useFeatureFlag from 'hooks/useFeatureFlag';

import InternalComments from 'components/admin/InternalComments';

import { useIntl } from 'utils/cl-intl';

import panelStyles from '../commentsPanel.module.css';
import messages from '../messages';

import PanelCommentDrafts from './PanelCommentDrafts';
import PublicComments from './PublicComments';

type CommentType = 'internal' | 'public';

interface Props {
  postId: string;
  className?: string;
  allowAnonymousParticipation?: boolean;
  showInternalComments: boolean;
  onUnauthenticatedCommentClick?: () => void;
  // Content under the comment tabs, such as an AI summary of the comments.
  panelHeader?: ReactNode;
}

// The comments of the back office's idea panel.
const PanelCommentsSection = ({
  postId,
  className,
  allowAnonymousParticipation,
  showInternalComments,
  onUnauthenticatedCommentClick,
  panelHeader,
}: Props) => {
  const { formatMessage } = useIntl();
  const isInternalCommentingEnabled = useFeatureFlag({
    name: 'internal_commenting',
  });
  const isInternalCommentingAllowed = useFeatureFlag({
    name: 'internal_commenting',
    onlyCheckAllowed: true,
  });
  // The panel opens on the participants' comments, as the library does.
  const [selectedTab, setSelectedTab] = useState<CommentType>('public');
  const { data: idea } = useIdeaById(postId);

  if (!idea) return null;

  const showTabs =
    showInternalComments &&
    !(isInternalCommentingAllowed && !isInternalCommentingEnabled);

  const publicComments = (
    <PublicComments
      postId={postId}
      allowAnonymousParticipation={allowAnonymousParticipation}
      className={className}
      onUnauthenticatedCommentClick={onUnauthenticatedCommentClick}
    />
  );

  return (
    <PanelCommentDrafts key={postId}>
      {showTabs ? (
        <Tabs
          selectedKey={selectedTab}
          onSelectionChange={(key) =>
            setSelectedTab(key === 'internal' ? 'internal' : 'public')
          }
        >
          <TabList
            aria-label={formatMessage(messages.commentsTab)}
            size="small"
          >
            <Tab id="public" data-cy="e2e-comments-tab-public">
              {`${formatMessage(messages.commentsTab)} (${
                idea.data.attributes.comments_count
              })`}
            </Tab>
            <Tab id="internal" data-cy="e2e-comments-tab-internal">
              {`${formatMessage(messages.internalConversation)} (${
                idea.data.attributes.internal_comments_count
              })`}
            </Tab>
          </TabList>
          {panelHeader}
          {selectedTab === 'public' ? (
            publicComments
          ) : (
            <>
              {!isInternalCommentingAllowed && (
                <div className={panelStyles.notice}>
                  <Banner tone="info">
                    {formatMessage(messages.internalCommentingNudgeMessage)}
                  </Banner>
                </div>
              )}
              {isInternalCommentingEnabled && (
                <InternalComments postId={postId} className={className} />
              )}
            </>
          )}
        </Tabs>
      ) : (
        publicComments
      )}
    </PanelCommentDrafts>
  );
};

export default PanelCommentsSection;
