import React, { useRef, useState } from 'react';

import { ListBoxOption } from 'design-system/ListBox';
import { DialogTrigger } from 'design-system/Popover';
import { InlineTagGroup, Tag, TagAdd } from 'design-system/TagGroup';
import TagPicker from 'design-system/TagPicker';
import { Key } from 'design-system/types';

import useUpdateIdeaTags from 'api/idea_tags/useUpdateIdeaTags';
import { IIdeaData } from 'api/ideas/types';
import useUpdateIdea from 'api/ideas/useUpdateIdea';

import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import messages from '../messages';
import useTagChips from '../useTagChips';
import useTagOptions from '../useTagOptions';
import { topicIds } from '../utils';

import PropertyRow from './PropertyRow';
import styles from './SidePanel.module.css';
import { tagsSave } from './tagsSave';

interface Props {
  idea: IIdeaData;
  // Tags: the ones set by hand, where more can be added. Auto tags: the ones
  // Auto-tag set, which a manager can take off. A tag added by hand is not an
  // auto tag, so it is added in the Tags row only.
  source: 'people' | 'ai';
}

// One row of an idea's or a survey response's tags, as in the list's Tags
// and Auto tags columns.
const TagsProperty = ({ idea, source }: Props) => {
  const { formatMessage } = useIntl();
  const tagOptions = useTagOptions(idea.relationships.project.data.id);
  const { mutate: updateIdea } = useUpdateIdea();
  const { mutate: updateTags } = useUpdateIdeaTags();
  // The picked tags show straight away. They give way to the saved ones once
  // the last save is done, or roll back if it fails.
  const [pendingTagIds, setPendingTagIds] = useState<string[] | null>(null);
  const lastSave = useRef(0);
  const selected = pendingTagIds ?? topicIds(idea);
  const chips = useTagChips(idea, selected).filter(
    (chip) => chip.isAuto === (source === 'ai')
  );
  const label = formatMessage(
    source === 'ai' ? autoTagMessages.autoTags : messages.filterTags
  );

  const saveTags = (tagIds: string[]) => {
    const save = ++lastSave.current;
    setPendingTagIds(tagIds);
    const onSettled = () => {
      if (save === lastSave.current) setPendingTagIds(null);
    };

    const request = tagsSave(idea, selected, tagIds);
    if (request.kind === 'idea') {
      updateIdea(
        { id: idea.id, requestBody: { topic_ids: request.topicIds } },
        { onSettled }
      );
    } else {
      updateTags(
        {
          ideaIds: [idea.id],
          addTagIds: request.addTagIds,
          removeTagIds: request.removeTagIds,
        },
        { onSettled }
      );
    }
  };

  const handleRemove = (keys: Set<Key>) =>
    saveTags(selected.filter((id) => !keys.has(id)));

  const handleSelectionChange = (keys: Set<Key>) => {
    const added = tagOptions
      .map((option) => option.value)
      .filter((tagId) => keys.has(tagId) && !selected.includes(tagId));
    saveTags([...selected.filter((id) => keys.has(id)), ...added]);
  };

  return (
    <PropertyRow label={label}>
      <InlineTagGroup
        aria-label={label}
        onRemove={handleRemove}
        className={styles.tagList}
      >
        {chips.map((chip) => (
          <Tag key={chip.id} id={chip.id} variant="outlined">
            {chip.label}
          </Tag>
        ))}
      </InlineTagGroup>
      {source === 'people' && (
        <span
          className={styles.addTag}
          data-after-tags={chips.length > 0 || undefined}
        >
          <DialogTrigger>
            <TagAdd variant="link">{formatMessage(messages.addTag)}</TagAdd>
            <TagPicker
              aria-label={label}
              items={tagOptions.map((option) => ({
                id: option.value,
                label: option.label,
              }))}
              selectedKeys={new Set(selected)}
              onSelectionChange={handleSelectionChange}
            >
              {(tag) => <ListBoxOption id={tag.id}>{tag.label}</ListBoxOption>}
            </TagPicker>
          </DialogTrigger>
        </span>
      )}
    </PropertyRow>
  );
};

export default TagsProperty;
