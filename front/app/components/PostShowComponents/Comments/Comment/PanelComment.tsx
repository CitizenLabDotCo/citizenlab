import React, { useState } from 'react';

import Avatar from 'design-system/Avatar';
import Badge from 'design-system/Badge';
import CommentRow from 'design-system/CommentRow';

import { ICommentData } from 'api/comments/types';
import { IIdeaData } from 'api/ideas/types';
import { IUser } from 'api/users/types';

import useLocale from 'hooks/useLocale';

import UserName from 'components/UI/UserName';
import userNameMessages from 'components/UI/UserName/messages';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import messages from '../messages';

import CommentBody from './CommentBody';
import CommentReplyButton from './CommentReplyButton';
import CommentsMoreActions from './CommentsMoreActions';

interface Props {
  comment: ICommentData;
  commentType: 'parent' | 'child';
  author: IUser | undefined;
  ideaId: string | undefined;
  projectId?: string | null;
  authorCanModerate: boolean;
  idea?: IIdeaData;
}

// The comment as a row of the back office's idea panel: initial, name, time,
// the text, then its actions as quiet links.
const PanelComment = ({
  comment,
  commentType,
  author,
  ideaId,
  projectId,
  authorCanModerate,
  idea,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const [editing, setEditing] = useState(false);
  const { attributes } = comment;

  if (attributes.publication_status !== 'published') return null;

  const authorId = author?.data.id ?? null;
  const initial = attributes.anonymous
    ? undefined
    : author?.data.attributes.first_name?.charAt(0).toUpperCase();

  return (
    <CommentRow
      avatar={
        initial ? (
          <Avatar size={28} initials={initial} tone="muted" />
        ) : (
          <Avatar
            size={28}
            content="image"
            alt={formatMessage(userNameMessages.anonymous)}
          />
        )
      }
      name={
        <>
          {/* A moderator's name reads like any other; red is for danger only,
              so their role shows as the library's badge. */}
          <UserName
            userId={authorId}
            isLinkToProfile={!!authorId}
            color="var(--gv-text-primary)"
            fontSize={12}
            fontWeight={500}
            anonymous={attributes.anonymous}
          />
          {authorCanModerate && (
            <Badge>{formatMessage(messages.official)}</Badge>
          )}
        </>
      }
      time={timeAgo(Date.parse(attributes.created_at), locale) ?? ''}
      isReply={commentType === 'child'}
      actions={
        !editing && (
          <>
            <CommentReplyButton
              commentId={comment.id}
              commentType={commentType}
              authorId={authorId}
              idea={idea}
              comment={comment}
            />
            <CommentsMoreActions
              projectId={projectId}
              comment={comment}
              onCommentEdit={() => setEditing(true)}
              ideaId={ideaId}
            />
          </>
        )
      }
    >
      <CommentBody
        commentId={comment.id}
        commentType={commentType}
        editing={editing}
        onCommentSaved={() => setEditing(false)}
        onCancelEditing={() => setEditing(false)}
        ideaId={ideaId}
      />
    </CommentRow>
  );
};

export default PanelComment;
