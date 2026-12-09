import React from 'react';

import { IconName } from 'design-system/Icon';

import { IInputTopicData } from 'api/input_topics/types';
import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';
import usePrescreeningStatusFilter from 'components/admin/PostManager/components/FilterSidebar/statuses/usePrescreeningStatusFilter';
import postManagerMessages from 'components/admin/PostManager/messages';
import useAssigneeOptions from 'components/admin/PostManager/useAssigneeOptions';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { getFullName } from 'utils/textUtils';

import messages from '../messages';
import { Option } from '../OptionList';
import {
  ALL_PHASES,
  isReplyFilter,
  isSourceFilter,
  ManagerFilters,
  SetFilters,
} from '../useManagerParams';
import { PhaseCounts } from '../usePhaseCounts';
import usePickerOptions from '../usePickerOptions';
import { toggled } from '../utils';

import useAiAttributeCategories from './useAiAttributeCategories';
import useAutoTagsCategory from './useAutoTagsCategory';
import useChannelCategory from './useChannelCategory';
import useLikelySpamCategory from './useLikelySpamCategory';
import useTagsCategory from './useTagsCategory';

export type FilterCategoryKey =
  | 'phase'
  | 'source'
  | 'channel'
  | 'sentiment'
  | 'language'
  | 'controversial'
  | 'status'
  | 'assignee'
  | 'tags'
  | 'autoTags'
  | 'reply'
  | 'signedUp'
  | 'cause'
  | 'agreement'
  | 'contentWarnings'
  | 'likelySpam'
  | 'deleted';

export interface FilterCategory {
  key: FilterCategoryKey;
  label: string;
  icon: IconName;
  options: Option[];
  selected: string[];
  multiple: boolean;
  /** A filter that is only on or off: its chip shows just its label. */
  isToggle?: boolean;
  /** Says why there are no options, in grey. */
  emptyLabel?: string;
  isActive: boolean;
  toggle: (value: string) => void;
  clear: () => void;
}

interface Props {
  type: ManagerType;
  projectId: string;
  phase: IPhaseData;
  filters: ManagerFilters;
  setFilters: SetFilters;
  counts: PhaseCounts | undefined;
  /** Where Auto-tag is on: the project's auto tags, and the inputs without any. */
  autoTags?: {
    tags: IInputTopicData[];
    untaggedCount: number | undefined;
  };
}

const useFilterCategories = ({
  type,
  projectId,
  phase,
  filters,
  setFilters,
  counts,
  autoTags,
}: Props): FilterCategory[] => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const isProposals = type === 'ProjectProposals';
  const { statuses, tagOptions, phaseOptions } = usePickerOptions(
    type,
    projectId
  );
  const assigneeOptions = useAssigneeOptions(projectId, getFullName);
  const prescreening = usePrescreeningStatusFilter(type);
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: counts?.byChannel,
  });
  // Auto tags have their own category.
  const autoTagIds = (autoTags?.tags ?? []).map((topic) => topic.id);
  const isAutoTag = (id: string) => autoTagIds.includes(id);
  const tagsCategory = useTagsCategory({
    options: tagOptions.filter((option) => !isAutoTag(option.value)),
    selected: filters.topics.filter((id) => !isAutoTag(id)),
    onChange: (topics) =>
      setFilters({ topics: [...topics, ...filters.topics.filter(isAutoTag)] }),
    counts: counts?.byTopic,
  });
  const autoTagsCategory = useAutoTagsCategory({
    autoTags: autoTags?.tags ?? [],
    filters,
    setFilters,
    inputTerm: phase.attributes.input_term,
    counts: counts?.byTopic,
    untaggedCount: autoTags?.untaggedCount,
  });
  const aiAttributeCategories = useAiAttributeCategories({
    filters,
    setFilters,
    counts: counts?.aiAttributes,
  });
  const likelySpamCategory = useLikelySpamCategory({
    isSelected: !!filters.likelySpam,
    onChange: (likelySpam) => setFilters({ likelySpam }),
    count: counts?.likelySpam,
  });

  const statusOptions: Option[] = statuses.map((status) => {
    const isPrescreening = status.attributes.code === 'prescreening';
    const disabled = isPrescreening && !prescreening.isEnabled;

    return {
      value: status.id,
      label: localize(status.attributes.title_multiloc),
      color: status.attributes.color,
      count: counts?.byStatus[status.id] ?? 0,
      disabled,
      disabledReason: prescreening.showPrescreeningUpsellTooltip ? (
        <FormattedMessage {...postManagerMessages.prescreeningTooltipUpsell} />
      ) : prescreening.showPhaseSettingIsDisabledTooltip ? (
        <FormattedMessage
          {...postManagerMessages.prescreeningTooltipPhaseDisabled}
        />
      ) : undefined,
    };
  });

  const categories: FilterCategory[] = [
    {
      key: 'source',
      label: formatMessage(messages.filterSource),
      icon: 'download-16',
      options: [
        {
          value: 'online',
          label: formatMessage(messages.sourceOnline),
          count: counts?.online,
        },
        {
          value: 'imported',
          label: formatMessage(messages.sourceImported),
          count: counts?.imported,
        },
      ],
      selected: filters.source ? [filters.source] : [],
      multiple: false,
      isActive: !!filters.source,
      toggle: (value) => {
        if (!isSourceFilter(value)) return;
        setFilters({ source: value === filters.source ? undefined : value });
      },
      clear: () => setFilters({ source: undefined }),
    },
    channelCategory,
    {
      key: 'status',
      label: formatMessage(messages.filterStatus),
      icon: 'status-16',
      options: statusOptions,
      selected: filters.statuses,
      multiple: true,
      isActive: filters.statuses.length > 0,
      toggle: (value) =>
        setFilters({ statuses: toggled(filters.statuses, value) }),
      clear: () => setFilters({ statuses: [] }),
    },
    {
      key: 'assignee',
      label: formatMessage(messages.filterAssignee),
      icon: 'user-16',
      options: assigneeOptions.map((option) => ({
        ...option,
        count: counts?.byAssignee && (counts.byAssignee[option.value] ?? 0),
      })),
      selected: filters.assignees,
      multiple: true,
      isActive: filters.assignees.length > 0,
      toggle: (value) =>
        setFilters({ assignees: toggled(filters.assignees, value) }),
      clear: () => setFilters({ assignees: [] }),
    },
    tagsCategory,
    {
      key: 'reply',
      label: formatMessage(messages.filterReply),
      icon: 'message-square-16',
      options: [
        {
          value: 'awaiting',
          label: formatMessage(messages.replyAwaiting),
          count: counts?.awaiting,
        },
        {
          value: 'replied',
          label: formatMessage(messages.replyReplied),
          count: counts?.replied,
        },
      ],
      selected: filters.reply ? [filters.reply] : [],
      multiple: false,
      isActive: !!filters.reply,
      toggle: (value) => {
        if (!isReplyFilter(value)) return;
        setFilters({ reply: value === filters.reply ? undefined : value });
      },
      clear: () => setFilters({ reply: undefined }),
    },
  ];

  if (counts?.contentWarnings !== undefined || filters.contentWarnings) {
    const label = formatMessage(messages.contentWarnings);

    categories.push({
      key: 'contentWarnings',
      label,
      icon: 'info-16',
      options: [{ value: 'flagged', label, count: counts?.contentWarnings }],
      selected: filters.contentWarnings ? ['flagged'] : [],
      multiple: false,
      isActive: !!filters.contentWarnings,
      toggle: () => setFilters({ contentWarnings: !filters.contentWarnings }),
      clear: () => setFilters({ contentWarnings: false }),
    });
  }

  if (likelySpamCategory) categories.push(likelySpamCategory);
  // What Auto-tag found out comes with AI analysis too.
  if (autoTags) categories.push(autoTagsCategory, ...aiAttributeCategories);

  // Proposals only ever belong to the phase they were posted in.
  if (isProposals) return categories;

  const phaseCategory: FilterCategory = {
    key: 'phase',
    label: formatMessage(messages.filterPhase),
    icon: 'calendar-16',
    options: [
      {
        value: ALL_PHASES,
        label: formatMessage(postManagerMessages.allPhases),
      },
      ...phaseOptions,
    ],
    selected: [filters.phase ?? ALL_PHASES],
    multiple: false,
    isActive: filters.phase !== phase.id,
    toggle: (value) =>
      setFilters({ phase: value === ALL_PHASES ? undefined : value }),
    clear: () => setFilters({ phase: phase.id }),
  };

  return [phaseCategory, ...categories];
};

export default useFilterCategories;
