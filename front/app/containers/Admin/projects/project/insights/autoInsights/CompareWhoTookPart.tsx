import React from 'react';

import HeatmapCell from 'design-system/HeatmapCell';
import IconButton from 'design-system/IconButton';
import InlineStatus from 'design-system/InlineStatus';
import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';
import Skeleton from 'design-system/Skeleton';
import Text from 'design-system/Text';

import { AutoInsightsUnit } from 'api/phase_auto_insights/types';
import usePhaseAutoInsights from 'api/phase_auto_insights/usePhaseAutoInsights';
import usePhaseAutoInsightsHeatmap from 'api/phase_auto_insights/usePhaseAutoInsightsHeatmap';
import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import askAiMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/messages';
import useInputTermLabels from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useInputTermLabels';

import { useIntl } from 'utils/cl-intl';

import styles from './CompareWhoTookPart.module.css';
import { cellKey, changeFromAverage, heatmapLevel } from './findings';
import messages from './messages';
import useCompareParams, { Comparison } from './useCompareParams';
import useFindingText from './useFindingText';
import useSummarizeInChat from './useSummarizeInChat';

// The only rows there are.
const AUTO_TAGS = 'autoTags';
// Fits a count over a change such as "+122%".
const MIN_CELL_WIDTH = 64;

// The cell a finding opened may sit far down or across the grid: it comes
// into view once, when it is drawn. A stable function, so React calls it
// only when the cell attaches, not on every render.
const scrollIntoView = (cell: HTMLTableCellElement | null) =>
  cell?.scrollIntoView({ block: 'center', inline: 'nearest' });

interface Props {
  phase: IPhaseData;
  comparison: Comparison;
  // Shows a chat beside the dashboard; none without questions in the plan.
  openChat: ((chatId: string) => void) | undefined;
}

/**
 * The auto tags as rows and the answers to a demographic question as
 * columns: how much more or less than average each group posts, likes,
 * dislikes or takes part in each tag.
 */
const CompareWhoTookPart = ({ phase, comparison, openChat }: Props) => {
  const { formatMessage, formatNumber } = useIntl();
  const localize = useLocalize();
  const { capitalizedTerms, inputTerm } = useInputTermLabels();
  const { open, close } = useCompareParams();
  const { sentence } = useFindingText();
  const chat = useSummarizeInChat(phase, openChat);
  const { data: autoInsights } = usePhaseAutoInsights(phase.id);
  const customFields = autoInsights?.data.attributes.custom_fields ?? [];
  const units = autoInsights?.data.attributes.units ?? [];
  const customFieldId = comparison.customFieldId ?? customFields.at(0)?.id;
  const { data: heatmap } = usePhaseAutoInsightsHeatmap({
    phaseId: phase.id,
    unit: comparison.unit,
    customFieldId,
  });

  const unitLabels: Record<AutoInsightsUnit, string> = {
    inputs: capitalizedTerms,
    likes: formatMessage(messages.likes),
    dislikes: formatMessage(messages.dislikes),
    participants: formatMessage(messages.participants),
  };

  // Another question or count has other cells: none stays outlined.
  const change = (changes: Partial<Comparison>) =>
    open({ unit: comparison.unit, customFieldId, ...changes, cell: undefined });

  const renderGrid = () => {
    if (!heatmap) return <Skeleton shape="block" height={240} />;

    const { tags, bins, cells, custom_field, unit } = heatmap.data.attributes;
    const cellsByKey = new Map(
      cells.map((cell) => [cellKey(cell.tag_id, cell.bin_id), cell])
    );

    return (
      <div className={styles.scroller}>
        <table
          className={styles.grid}
          // Each answer keeps room for its count and change; many answers
          // scroll sideways rather than squeeze.
          style={{ minWidth: `calc(20% + ${bins.length * MIN_CELL_WIDTH}px)` }}
        >
          <thead>
            <tr>
              <td className={styles.corner} />
              {bins.map((bin) => (
                <th key={bin.id} scope="col" className={styles.answer}>
                  {localize(bin.answer_multiloc)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.id}>
                <th scope="row" className={styles.tag}>
                  {tag.name}
                </th>
                {bins.map((bin) => {
                  const key = cellKey(tag.id, bin.id);
                  const cell = cellsByKey.get(key);
                  if (!cell) return <td key={bin.id} />;

                  const text = sentence({
                    unit,
                    count: cell.count,
                    lift: cell.lift,
                    tag: tag.name,
                    answer: bin.answer_multiloc,
                    question: custom_field.title_multiloc,
                  });
                  const { summarize } = chat;

                  const isSelected = comparison.cell === key;

                  return (
                    <td
                      key={bin.id}
                      ref={isSelected ? scrollIntoView : undefined}
                    >
                      <HeatmapCell
                        count={cell.count}
                        change={
                          cell.count > 0
                            ? formatNumber(changeFromAverage(cell.lift), {
                                style: 'percent',
                                signDisplay: 'always',
                                maximumFractionDigits: 0,
                              })
                            : undefined
                        }
                        level={heatmapLevel(cell)}
                        isSelected={isSelected}
                        aria-label={text}
                        onPress={
                          summarize && cell.count > 0
                            ? () =>
                                summarize({
                                  key: `${unit}:${key}`,
                                  finding: text,
                                  ideaIds: cell.idea_ids,
                                })
                            : undefined
                        }
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <section
      className={styles.compare}
      aria-label={formatMessage(messages.compareTitle)}
    >
      <div className={styles.header}>
        <IconButton
          icon="arrow-left-16"
          aria-label={formatMessage(messages.back)}
          onPress={close}
        />
        <Text as="h2" variant="uiStrong" tone="primary">
          {formatMessage(messages.compareTitle)}
        </Text>
      </div>
      <div className={styles.controls}>
        <div className={styles.control}>
          <Select
            label={formatMessage(messages.compare)}
            size={32}
            value={AUTO_TAGS}
            isDisabled
          >
            <ListBoxOption id={AUTO_TAGS}>
              {formatMessage(messages.autoTags)}
            </ListBoxOption>
          </Select>
        </div>
        <div className={styles.control}>
          <Select
            label={formatMessage(messages.by)}
            size={32}
            value={customFieldId ?? null}
            onChange={(key) =>
              key !== null && change({ customFieldId: String(key) })
            }
          >
            {customFields.map((customField) => (
              <ListBoxOption key={customField.id} id={customField.id}>
                {localize(customField.title_multiloc)}
              </ListBoxOption>
            ))}
          </Select>
        </div>
        <div className={styles.control}>
          <Select
            label={formatMessage(messages.counting)}
            size={32}
            value={comparison.unit}
            onChange={(key) => {
              const unit = units.find((item) => item === key);
              if (unit) change({ unit });
            }}
          >
            {units.map((unit) => (
              <ListBoxOption key={unit} id={unit}>
                {unitLabels[unit]}
              </ListBoxOption>
            ))}
          </Select>
        </div>
      </div>
      {customFieldId && renderGrid()}
      <Text variant="small" tone="tertiary">
        {formatMessage(messages.legend, {
          noun: formatMessage(messages.pluralTerm, { term: inputTerm }),
        })}
      </Text>
      {chat.retry && (
        <InlineStatus
          message={formatMessage(askAiMessages.answerFailed)}
          action={{
            label: formatMessage(askAiMessages.tryAgain),
            onPress: chat.retry,
          }}
        />
      )}
    </section>
  );
};

export default CompareWhoTookPart;
