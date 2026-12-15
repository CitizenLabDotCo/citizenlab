import React from 'react';

import { flushSync } from 'react-dom';

import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  jumpConflicts,
  jumpSources,
  jumpTargets,
  moveJump,
  usesQuestion,
} from 'components/FormBuilder/edit/jumps';
import {
  isTargetAfter,
  pageNext,
  withPageNext,
} from 'components/FormBuilder/edit/logic';

import { useIntl } from 'utils/cl-intl';
import { Jump } from 'utils/formLogic/types';

import JumpRule from './JumpRule';
import styles from './LogicModal.module.css';
import messages from './messages';
import useLogicLabels from './useLogicLabels';

const NEXT_PAGE = 'next-page';

// A rule's card: the key keeps it the same element when the rule moves, so it
// can slide to its new place.
export type JumpCard = { key: number; isExpanded: boolean };

// Runs the change as a view transition where the browser has them, so cards
// visibly slide to their new places.
const withTransition = (change: () => void) => {
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  if (reduceMotion || !('startViewTransition' in document)) {
    change();
    return;
  }
  document.startViewTransition(() => flushSync(change));
};

type Props = {
  fields: IFlatCustomField[];
  page: IFlatCustomField;
  jumps: Jump[];
  // One per rule, in the order of the rules.
  cards: JumpCard[];
  highlightedId: string | undefined;
  onChange: (jumps: Jump[], cards: JumpCard[]) => void;
  onCardsChange: (cards: JumpCard[]) => void;
  onPageChange: (page: IFlatCustomField) => void;
};

const GoToTab = ({
  fields,
  page,
  jumps,
  cards,
  highlightedId,
  onChange,
  onCardsChange,
  onPageChange,
}: Props) => {
  const { formatMessage } = useIntl();
  const { pageLabel } = useLogicLabels(fields);
  const sources = jumpSources(fields, page.id);
  const targets = jumpTargets(fields, page.id);
  const conflicts = jumpConflicts(fields, jumps);
  const next = pageNext(fields, page);

  const move = (from: number, to: number) =>
    withTransition(() =>
      onChange(moveJump(jumps, from, to), moveJump(cards, from, to))
    );

  return (
    <div className={styles.tabContent}>
      {jumps.length > 0 ? (
        <>
          <p className={styles.hint}>{formatMessage(messages.rulesHint)}</p>
          <div className={styles.rules}>
            {jumps.map((jump, index) => {
              const card = cards.at(index);
              const key = card ? card.key : `rule-${index}`;
              return (
                <div
                  key={key}
                  style={{ viewTransitionName: `logic-rule-${key}` }}
                >
                  <JumpRule
                    fields={fields}
                    page={page}
                    jump={jump}
                    rank={index + 1}
                    isFirst={index === 0}
                    isLast={index === jumps.length - 1}
                    sources={sources}
                    targets={targets}
                    runsFirst={conflicts[index].map((earlier) => earlier + 1)}
                    isExpanded={card?.isExpanded ?? false}
                    onExpandedChange={(isExpanded) =>
                      onCardsChange(
                        cards.map((other, i) =>
                          i === index ? { ...other, isExpanded } : other
                        )
                      )
                    }
                    isHighlighted={
                      !!highlightedId && usesQuestion(jump, highlightedId)
                    }
                    onChange={(changed) =>
                      onChange(
                        jumps.map((other, i) =>
                          i === index ? changed : other
                        ),
                        cards
                      )
                    }
                    onMoveUp={() => move(index, index - 1)}
                    onMoveDown={() => move(index, index + 1)}
                    onRunFirst={() =>
                      move(index, Math.min(...conflicts[index]))
                    }
                    onDelete={() =>
                      onChange(
                        jumps.filter((_, i) => i !== index),
                        cards.filter((_, i) => i !== index)
                      )
                    }
                  />
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <p className={styles.empty}>
          {formatMessage(
            sources.length > 0 || targets.length === 0
              ? messages.noRules
              : messages.noJumpSources
          )}
        </p>
      )}
      {targets.length > 0 && (
        <div className={styles.otherwiseRow}>
          <span className={styles.otherwiseLabel}>
            {formatMessage(
              jumps.length > 0
                ? messages.otherwiseGoTo
                : messages.afterThisPageGoTo
            )}
          </span>
          <div className={styles.grow}>
            <Select
              aria-label={formatMessage(
                jumps.length > 0
                  ? messages.otherwiseGoTo
                  : messages.afterThisPageGoTo
              )}
              size={32}
              value={next ?? NEXT_PAGE}
              onChange={(key) =>
                onPageChange({
                  ...page,
                  logic: withPageNext(
                    fields,
                    page,
                    key === NEXT_PAGE || typeof key !== 'string'
                      ? undefined
                      : key
                  ),
                })
              }
              isInvalid={!isTargetAfter(fields, page.id, next)}
              errorMessage={
                isTargetAfter(fields, page.id, next)
                  ? undefined
                  : formatMessage(messages.targetError)
              }
              data-cy="e2e-logic-otherwise"
            >
              <ListBoxOption id={NEXT_PAGE}>
                {formatMessage(messages.nextPage)}
              </ListBoxOption>
              {targets.map((target) => (
                <ListBoxOption key={target.id} id={target.id}>
                  {pageLabel(target)}
                </ListBoxOption>
              ))}
            </Select>
          </div>
        </div>
      )}
    </div>
  );
};

export default GoToTab;
