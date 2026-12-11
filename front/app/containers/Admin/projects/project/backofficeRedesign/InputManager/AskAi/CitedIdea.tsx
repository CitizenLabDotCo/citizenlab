import React from 'react';

import { SourcePassage, SourceProperties } from 'design-system/SourceViewer';
import Spinner from 'design-system/Spinner';

import useIdeaById from 'api/ideas/useIdeaById';
import useInputTopics from 'api/input_topics/useInputTopics';
import useUserById from 'api/users/useUserById';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';
import { getFullName, htmlToPlainText } from 'utils/textUtils';

import autoTagMessages from '../AutoTag/messages';
import ChannelLabel from '../ChannelLabel';
import managerMessages from '../messages';
import usePickerOptions from '../usePickerOptions';
import { autoTopicIds } from '../utils';

import styles from './AskAi.module.css';
import messages from './messages';

interface Props {
  ideaId: string;
  projectId: string;
  type: ManagerType;
  // The words the answer quotes from the idea, marked in its text.
  quote: string | undefined;
}

// An idea an answer cites, to read next to the answer: what it says, and
// where it is in the manager's work.
const CitedIdea = ({ ideaId, projectId, type, quote }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locale = useLocale();
  const { data: idea } = useIdeaById(ideaId);
  const { statusOptions } = usePickerOptions(type, projectId);
  const { data: topics } = useInputTopics(projectId);
  const { data: assignee } = useUserById(
    idea?.data.relationships.assignee?.data?.id
  );

  if (!idea) return <Spinner />;

  const { attributes, relationships } = idea.data;
  const statusId = relationships.idea_status.data?.id;
  const autoTagIds = autoTopicIds(idea.data);
  const autoTags = (topics?.data ?? [])
    .filter((topic) => autoTagIds.includes(topic.id))
    .map((topic) => localize(topic.attributes.title_multiloc));
  const meta = [
    attributes.author_name ?? formatMessage(messages.anonymousAuthor),
    attributes.published_at &&
      timeAgo(Date.parse(attributes.published_at), locale),
    formatMessage(messages.likesCount, { count: attributes.likes_count }),
    formatMessage(messages.commentsCount, {
      count: attributes.comments_count,
    }),
  ].filter(Boolean);

  return (
    <>
      <h3 className={styles.citedInputTitle}>
        {localize(attributes.title_multiloc)}
      </h3>
      <p className={styles.citedInputMeta}>{meta.join(' · ')}</p>
      <SourcePassage
        text={htmlToPlainText(localize(attributes.body_multiloc))}
        passage={quote}
      />
      <SourceProperties
        items={[
          {
            label: formatMessage(managerMessages.filterStatus),
            value:
              statusOptions.find((option) => option.value === statusId)
                ?.label ?? null,
          },
          {
            label: formatMessage(managerMessages.filterAssignee),
            value: assignee ? getFullName(assignee.data) : null,
          },
          {
            label: formatMessage(managerMessages.filterSource),
            value: attributes.channel ? (
              <ChannelLabel channel={attributes.channel} />
            ) : null,
          },
          {
            label: formatMessage(autoTagMessages.autoTags),
            value: autoTags.length > 0 ? autoTags.join(', ') : null,
            emptyLabel:
              autoTagIds.length === 0
                ? formatMessage(autoTagMessages.noAutoTags)
                : undefined,
          },
        ]}
      />
    </>
  );
};

export default CitedIdea;
