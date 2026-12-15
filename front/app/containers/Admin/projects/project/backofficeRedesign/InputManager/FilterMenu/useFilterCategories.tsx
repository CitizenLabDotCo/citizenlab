import React, { ReactNode } from 'react';

import { IconName } from 'design-system/Icon';

import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';
import usePrescreeningStatusFilter from 'components/admin/PostManager/components/FilterSidebar/statuses/usePrescreeningStatusFilter';
import postManagerMessages from 'components/admin/PostManager/messages';
import useAssigneeOptions from 'components/admin/PostManager/useAssigneeOptions';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { capitalize, getFullName } from 'utils/textUtils';

import messages from '../messages';
import { Option } from '../OptionList';
import useAutoTagOptions from '../useAutoTagOptions';
import {
  ALL_PHASES,
  isReplyFilter,
  ManagerFilters,
  SetFilters,
} from '../useManagerParams';
import { PhaseCounts } from '../usePhaseCounts';
import usePickerOptions from '../usePickerOptions';
import { toggled } from '../utils';

import useAuthorCategories from './useAuthorCategories';
import useAutoTagsCategory from './useAutoTagsCategory';
import useChannelCategory from './useChannelCategory';
import useCountCategory from './useCountCategory';
import useFlagsCategory from './useFlagsCategory';
import useInputDateCategory from './useInputDateCategory';

export type FilterCategoryKey =
  | 'phase'
  | 'channel'
  | 'status'
  | 'assignee'
  | 'tags'
  | 'autoTags'
  | 'reply'
  | 'recent'
  | 'signedUp'
  | 'cause'
  | 'agreement'
  | 'flags'
  | 'gender'
  | 'domicile'
  | 'birthyear'
  | 'inputDate'
  | 'reactions'
  | 'comments';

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
  /** A field above the options that narrows them. */
  search?: { label: string; placeholder: string };
  /** After the line in the Filter menu, with the less used filters. */
  isSecondary?: boolean;
  /** Set elsewhere, such as from the Tags card: only its chip shows. */
  inMenu?: false;
  /** Greys the filter out in the menu, without its options; says why. */
  disabledReason?: string;
  /**
   * Fields shown in the menu in place of the options, e.g. "Above 5". The
   * options then only name the value for the chip.
   */
  content?: ReactNode;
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
}

const useFilterCategories = ({
  type,
  projectId,
  phase,
  filters,
  setFilters,
  counts,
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
  const autoTagOptions = useAutoTagOptions(phase.id);
  const autoTagsCategory = useAutoTagsCategory({
    options: autoTagOptions,
    selected: filters.autoTags,
    onChange: (autoTags) => setFilters({ autoTags }),
    counts: counts?.byAutoTag,
  });
  const flagsCategory = useFlagsCategory({
    filters,
    setFilters,
    contentWarningsCount: counts?.contentWarnings,
    likelySpamCount: counts?.likelySpam,
  });
  const authorCategories = useAuthorCategories({
    projectId,
    filters,
    setFilters,
    counts: counts?.byAuthorAnswer,
  });
  const inputDateCategory = useInputDateCategory({
    selected: filters.inputDate,
    onChange: (inputDate) => setFilters({ inputDate }),
    counts: counts?.byInputDate,
  });
  const reactionsCategory = useCountCategory({
    key: 'reactions',
    label: formatMessage(messages.filterReactions),
    icon: 'thumbs-up-16',
    filter: filters.reactions,
    onChange: (reactions) => setFilters({ reactions }),
  });
  const commentsCategory = useCountCategory({
    key: 'comments',
    label: formatMessage(messages.filterComments),
    icon: 'message-square-text-16',
    filter: filters.comments,
    onChange: (comments) => setFilters({ comments }),
  });

  const statusOptions: Option[] = statuses.map((status) => {
    const isPrescreening = status.attributes.code === 'prescreening';
    const disabled = isPrescreening && !prescreening.isEnabled;

    return {
      value: status.id,
      label: capitalize(localize(status.attributes.title_multiloc)),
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
    channelCategory,
    {
      key: 'status',
      label: formatMessage(messages.filterStatus),
      icon: 'circle-check-16',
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
    {
      key: 'tags',
      label: formatMessage(messages.filterTags),
      icon: 'tag-16',
      options: tagOptions.map((option) => ({
        ...option,
        count: counts?.byTopic[option.value] ?? 0,
      })),
      selected: filters.topics,
      multiple: true,
      isActive: filters.topics.length > 0,
      toggle: (value) => setFilters({ topics: toggled(filters.topics, value) }),
      clear: () => setFilters({ topics: [] }),
    },
    {
      key: 'reply',
      label: formatMessage(messages.filterReply),
      icon: 'message-square-text-16',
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
    // In the menu, under Tags, beside the project's tags.
    autoTagsCategory,
    ...(flagsCategory ? [{ ...flagsCategory, isSecondary: true }] : []),
    ...authorCategories.map((category) => ({ ...category, isSecondary: true })),
    { ...inputDateCategory, isSecondary: true },
    { ...reactionsCategory, isSecondary: true },
    { ...commentsCategory, isSecondary: true },
  ];

  // Set by the New stats; only its chip shows.
  if (filters.recent) {
    const label =
      filters.recent === 'ideas'
        ? formatMessage(messages.newInputs, {
            inputTerm: phase.attributes.input_term,
          })
        : formatMessage(messages.newComments);

    categories.push({
      key: 'recent',
      label,
      icon: 'calendar-16',
      inMenu: false,
      options: [{ value: filters.recent, label }],
      selected: [filters.recent],
      multiple: false,
      isToggle: true,
      isActive: true,
      toggle: () => setFilters({ recent: undefined }),
      clear: () => setFilters({ recent: undefined }),
    });
  }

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
    isSecondary: true,
    toggle: (value) =>
      setFilters({ phase: value === ALL_PHASES ? undefined : value }),
    clear: () => setFilters({ phase: phase.id }),
  };

  return [...categories, phaseCategory];
};

export default useFilterCategories;
