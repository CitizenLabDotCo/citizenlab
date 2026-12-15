import React from 'react';

import { ListBoxOption } from 'design-system/ListBox';
import { DialogTrigger } from 'design-system/Popover';
import { InlineTagGroup, Tag, TagAdd } from 'design-system/TagGroup';
import TagPicker from 'design-system/TagPicker';
import { Key } from 'design-system/types';

import useAddAnalysisTagging from 'api/analysis_taggings/useAddAnalysisTagging';
import useDeleteAnalysisTagging from 'api/analysis_taggings/useDeleteAnalysisTagging';
import useInvalidateAutoTags from 'api/phase_auto_tags/useInvalidateAutoTags';
import usePhaseAutoTags from 'api/phase_auto_tags/usePhaseAutoTags';

import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';

import PropertyRow from './PropertyRow';
import styles from './SidePanel.module.css';

interface Props {
  ideaId: string;
  // The phase whose main analysis holds the auto tags.
  phaseId: string;
}

/**
 * The input's auto tags: the tags of the phase's main analysis on it. As in
 * the AI analysis, a manager can take one off or put one on by hand, such as
 * to give By example its examples.
 */
const AutoTagsProperty = ({ ideaId, phaseId }: Props) => {
  const { formatMessage } = useIntl();
  const { data } = usePhaseAutoTags({ phaseId, ideaIds: [ideaId] });
  const { mutate: addTagging } = useAddAnalysisTagging();
  const { mutate: deleteTagging } = useDeleteAnalysisTagging();
  const invalidateAutoTags = useInvalidateAutoTags();
  const label = formatMessage(autoTagMessages.autoTags);

  const analysisId = data?.meta.analysis_id;
  const tags = data?.data ?? [];
  const taggings = (data?.meta.taggings ?? []).filter(
    (tagging) => tagging.input_id === ideaId
  );
  const taggedIds = taggings.map((tagging) => tagging.tag_id);
  const chips = tags.filter((tag) => taggedIds.includes(tag.id));

  // Without auto tags there is nothing to show or put on: no empty label.
  if (!analysisId || tags.length === 0) return null;

  const handleRemove = (keys: Set<Key>) =>
    taggings
      .filter((tagging) => keys.has(tagging.tag_id))
      .forEach((tagging) =>
        deleteTagging(
          { analysisId, id: tagging.id },
          { onSuccess: invalidateAutoTags }
        )
      );

  const handleSelectionChange = (keys: Set<Key>) => {
    tags
      .filter((tag) => keys.has(tag.id) && !taggedIds.includes(tag.id))
      .forEach((tag) =>
        addTagging(
          { analysisId, inputId: ideaId, tagId: tag.id },
          { onSuccess: invalidateAutoTags }
        )
      );
    handleRemove(new Set(taggedIds.filter((id) => !keys.has(id))));
  };

  return (
    <PropertyRow label={label}>
      <InlineTagGroup
        aria-label={label}
        onRemove={handleRemove}
        className={styles.tagList}
      >
        {chips.map((tag) => (
          <Tag key={tag.id} id={tag.id} variant="outlined">
            {tag.attributes.name}
          </Tag>
        ))}
      </InlineTagGroup>
      {tags.length > 0 && (
        <span
          className={styles.addTag}
          data-after-tags={chips.length > 0 || undefined}
        >
          <DialogTrigger>
            <TagAdd variant="link">
              {formatMessage(autoTagMessages.addAutoTag)}
            </TagAdd>
            <TagPicker
              aria-label={label}
              items={tags.map((tag) => ({
                id: tag.id,
                label: tag.attributes.name,
              }))}
              selectedKeys={new Set(taggedIds)}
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

export default AutoTagsProperty;
