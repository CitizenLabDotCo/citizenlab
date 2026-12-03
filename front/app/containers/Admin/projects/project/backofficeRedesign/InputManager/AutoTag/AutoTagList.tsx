import React from 'react';

import { InlineTagGroup, Tag } from 'design-system/TagGroup';
import { Key } from 'design-system/types';

import useUpdateIdeaTags from 'api/idea_tags/useUpdateIdeaTags';
import { IIdeaData } from 'api/ideas/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { autoTopicIds } from '../utils';

import styles from './AutoTag.module.css';

interface Props {
  idea: IIdeaData;
  label: string;
}

/**
 * The tags AI put on an input, with a sparkle. Each can be removed. Their
 * names leave out "internal": only moderators see auto tags anyway.
 */
const AutoTagList = ({ idea, label }: Props) => {
  const localize = useLocalize();
  const { data: topics } = useInputTopics(idea.relationships.project.data.id);
  const { mutate: updateTags } = useUpdateIdeaTags();
  const ids = autoTopicIds(idea);
  const tags = (topics?.data ?? []).filter((topic) => ids.includes(topic.id));

  if (tags.length === 0) return null;

  const remove = (keys: Set<Key>) =>
    updateTags({
      ideaIds: [idea.id],
      removeTagIds: ids.filter((id) => keys.has(id)),
    });

  return (
    <InlineTagGroup
      aria-label={label}
      className={styles.tagList}
      onRemove={remove}
    >
      {tags.map((topic) => (
        <Tag key={topic.id} id={topic.id} icon="sparkles-16">
          {localize(topic.attributes.full_title_multiloc)}
        </Tag>
      ))}
    </InlineTagGroup>
  );
};

export default AutoTagList;
