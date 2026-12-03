import React, { useState } from 'react';

import Badge from 'design-system/Badge';
import Banner from 'design-system/Banner';
import { ListBoxOption } from 'design-system/ListBox';
import Modal from 'design-system/Modal';
import { DialogTrigger } from 'design-system/Popover';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import { InlineTagGroup, Tag, TagAdd } from 'design-system/TagGroup';
import TagPicker from 'design-system/TagPicker';
import Text from 'design-system/Text';
import { Key } from 'design-system/types';

import { AutoTaggingMethod } from 'api/auto_tag_runs/types';
import useStartAutoTagRun from 'api/auto_tag_runs/useStartAutoTagRun';
import { IIdeaQueryParameters } from 'api/ideas/types';
import { ParticipationMethod } from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { useIntl } from 'utils/cl-intl';

import { Option } from '../OptionList';

import styles from './AutoTag.module.css';
import messages from './messages';
import {
  availableMethods,
  launchErrorMessage,
  METHOD_COPY,
  needsTags,
} from './methods';

type Filters = IIdeaQueryParameters<string | string[]>;

interface Props {
  phaseId: string;
  participationMethod: ParticipationMethod;
  // The parameters of the listed inputs, and of all the phase's inputs.
  listFilters: Filters;
  allFilters: Filters;
  listedCount: number | undefined;
  allCount: number | undefined;
  isFiltered: boolean;
  countLabel: (count: number) => string;
  tagOptions: Option[];
  onClose: () => void;
}

/** Picks which inputs to auto-tag, and how. The tags apply without a review. */
const AutoTagModal = ({
  phaseId,
  participationMethod,
  listFilters,
  allFilters,
  listedCount,
  allCount,
  isFiltered,
  countLabel,
  tagOptions,
  onClose,
}: Props) => {
  const { formatMessage } = useIntl();
  const analysisEnabled = useFeatureFlag({ name: 'analysis' });
  const advancedEnabled = useFeatureFlag({ name: 'advanced_autotagging' });
  const [scope, setScope] = useState<'all' | 'filtered'>('all');
  const [method, setMethod] = useState<AutoTaggingMethod>(
    advancedEnabled ? 'nlp_topic' : 'label_classification'
  );
  const [topicIds, setTopicIds] = useState<string[]>([]);
  const { mutate: start, isPending, error } = useStartAutoTagRun();

  const methods = availableMethods(participationMethod);
  const isMethodEnabled = (option: AutoTaggingMethod) =>
    analysisEnabled && (option === 'label_classification' || advancedEnabled);
  const pickedTags = tagOptions.filter((option) =>
    topicIds.includes(option.value)
  );
  const tagLabel = formatMessage(messages.tagsToAssign);

  const launch = () =>
    start(
      {
        phaseId,
        autoTaggingMethod: method,
        topicIds: needsTags(method) ? topicIds : [],
        filters: scope === 'filtered' ? listFilters : allFilters,
      },
      { onSuccess: onClose }
    );

  return (
    <Modal
      isOpen
      size={560}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isPending) onClose();
      }}
      title={formatMessage(messages.autoTag)}
      description={formatMessage(messages.modalDescription)}
      primaryAction={{
        label: formatMessage(messages.launch),
        onPress: launch,
        isPending,
        isDisabled:
          !isMethodEnabled(method) ||
          (needsTags(method) && topicIds.length === 0),
      }}
      secondaryAction={{ label: formatMessage(messages.cancel) }}
      isCloseDisabled={isPending}
    >
      <div className={styles.form}>
        {error && (
          <Banner tone="error">
            {formatMessage(launchErrorMessage(error))}
          </Banner>
        )}
        <RadioGroup
          label={formatMessage(messages.whatToTag)}
          value={scope}
          onChange={(value) =>
            setScope(value === 'filtered' ? 'filtered' : 'all')
          }
        >
          <Radio value="all">
            {formatMessage(messages.allInputs, {
              count: countLabel(allCount ?? 0),
            })}
          </Radio>
          <Radio value="filtered" isDisabled={!isFiltered}>
            {isFiltered
              ? formatMessage(messages.filteredInputs, {
                  count: countLabel(listedCount ?? 0),
                })
              : formatMessage(messages.noActiveFilters)}
          </Radio>
        </RadioGroup>
        <RadioGroup
          label={formatMessage(messages.howToTag)}
          value={method}
          onChange={(value) => {
            const picked = methods.find((option) => option === value);
            if (picked) setMethod(picked);
          }}
        >
          {methods.map((option) => (
            <Radio
              key={option}
              value={option}
              disabledReason={
                isMethodEnabled(option)
                  ? undefined
                  : formatMessage(messages.upsell)
              }
            >
              <span className={styles.option}>
                <span className={styles.optionTitle}>
                  <Text as="span" variant="ui" tone="primary">
                    {formatMessage(METHOD_COPY[option].title)}
                  </Text>
                  {option === 'nlp_topic' && (
                    <Badge use="note">
                      {formatMessage(messages.recommended)}
                    </Badge>
                  )}
                </span>
                <Text as="span" variant="small" tone="secondary">
                  {formatMessage(METHOD_COPY[option].description)}
                </Text>
              </span>
            </Radio>
          ))}
          <Radio
            value="platform_topic"
            disabledReason={formatMessage(messages.platformTagsAlreadyApplied)}
          >
            <span className={styles.option}>
              <Text as="span" variant="ui" tone="primary">
                {formatMessage(messages.platformTitle)}
              </Text>
              <Text as="span" variant="small" tone="secondary">
                {formatMessage(messages.platformDescription)}
              </Text>
            </span>
          </Radio>
        </RadioGroup>
        {needsTags(method) && (
          <div className={styles.tags}>
            <Text variant="uiStrong" tone="primary">
              {tagLabel}
            </Text>
            <div className={styles.tagList}>
              <InlineTagGroup
                aria-label={tagLabel}
                className={styles.tagList}
                onRemove={(keys: Set<Key>) =>
                  setTopicIds(topicIds.filter((id) => !keys.has(id)))
                }
              >
                {pickedTags.map((option) => (
                  <Tag key={option.value} id={option.value}>
                    {option.label}
                  </Tag>
                ))}
              </InlineTagGroup>
              <DialogTrigger>
                <TagAdd>{formatMessage(messages.addTag)}</TagAdd>
                <TagPicker
                  aria-label={tagLabel}
                  items={tagOptions.map((option) => ({
                    id: option.value,
                    label: option.label,
                  }))}
                  selectedKeys={new Set(topicIds)}
                  onSelectionChange={(keys) =>
                    setTopicIds(
                      tagOptions
                        .map((option) => option.value)
                        .filter((id) => keys.has(id))
                    )
                  }
                >
                  {(tag) => (
                    <ListBoxOption id={tag.id}>{tag.label}</ListBoxOption>
                  )}
                </TagPicker>
              </DialogTrigger>
            </div>
            <Text variant="small" tone="secondary">
              {method === 'few_shot_classification'
                ? `${formatMessage(messages.examplesHint)} ${formatMessage(
                    messages.publicTagsHint
                  )}`
                : formatMessage(messages.publicTagsHint)}
            </Text>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default AutoTagModal;
