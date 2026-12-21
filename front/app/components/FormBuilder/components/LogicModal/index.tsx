import React, { useState } from 'react';

import Button from 'design-system/Button';
import Modal from 'design-system/Modal';
import SegmentedTabs, {
  SegmentedTab,
  SegmentedTabList,
} from 'design-system/SegmentedTabs';
import { TabPanel } from 'design-system/Tabs';
import { Key } from 'design-system/types';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  builderOperators,
  displayConditionError,
  displaySources,
} from 'components/FormBuilder/displayConditions';
import {
  jumpError,
  jumpSources,
  jumpsOf,
  conditionFor,
  newJump,
  pageQuestions,
  setJumps,
} from 'components/FormBuilder/edit/jumps';
import { usesQuestion } from 'components/FormBuilder/edit/logic';

import { useIntl } from 'utils/cl-intl';
import { Rule, Jump } from 'utils/formLogic/types';

import AddConditionMenu from './AddConditionMenu';
import GoToTab, { JumpCard } from './GoToTab';
import styles from './LogicModal.module.css';
import messages from './messages';
import ShowHideTab from './ShowHideTab';
import useLogicLabels from './useLogicLabels';

// The page the modal shows, and the question it was opened from.
export type LogicModalTarget = { pageId: string; questionId?: string };

type Props = {
  fields: IFlatCustomField[];
  target: LogicModalTarget;
  onFieldsChange: (
    update: (fields: IFlatCustomField[]) => IFlatCustomField[]
  ) => void;
  onClose: () => void;
};

// The logic of one page: its jumps ("Go to") and the conditions of the page
// and its questions ("Show and hide"). Opened from a question, the rules
// about it are open and highlighted; the others are closed.
const LogicModal = ({ fields, target, onFieldsChange, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const { pageLabel } = useLogicLabels(fields);
  const page = fields.find(({ id }) => id === target.pageId);
  const jumps = page ? jumpsOf(page) : [];
  const questions = page ? pageQuestions(fields, page.id) : [];
  const onPage = page ? [page, ...questions] : [];
  const shown = onPage.filter(({ logic }) => logic.display);

  const highlightedId = target.questionId;
  // Open: the rules about the question, and the ones with an error.
  const openFor = (questionId: string | undefined) =>
    jumps.map(
      (jump) =>
        (!!questionId && usesQuestion(jump, questionId)) ||
        (!!page && !!jumpError(fields, page.id, jump))
    );
  const shownFor = (questionId: string | undefined) =>
    shown
      .filter(
        (field) =>
          field.id === questionId || !!displayConditionError(field, fields)
      )
      .map(({ id }) => id);

  // Starts on Show and hide for a question that can't carry a jump, or when
  // that is all the logic there is about what it was opened from.
  const [tab, setTab] = useState<Key>(() => {
    const id = target.questionId;
    const canJump =
      !id || jumpSources(fields, target.pageId).some((q) => q.id === id);
    if (!canJump) return 'showHide';
    const hasJumps = id
      ? openFor(id).some(Boolean)
      : jumps.length > 0 || !!page?.logic.next;
    const hasDisplay = id ? shownFor(id).length > 0 : shown.length > 0;
    return !hasJumps && hasDisplay ? 'showHide' : 'goTo';
  });
  const [jumpCards, setJumpCards] = useState<JumpCard[]>(() =>
    openFor(target.questionId).map((isExpanded, key) => ({ key, isExpanded }))
  );
  const [expandedDisplays, setExpandedDisplays] = useState(() =>
    shownFor(target.questionId)
  );

  if (!page) return null;

  const added = newJump(fields, page.id, target.questionId);

  const changeJumps = (changed: Jump[], cards: JumpCard[]) => {
    onFieldsChange((fields) => setJumps(fields, page.id, changed));
    setJumpCards(cards);
  };

  const changeDisplay = (fieldId: string, display: Rule | undefined) =>
    onFieldsChange((fields) =>
      fields.map((field) => {
        if (field.id !== fieldId) return field;
        const { display: _, ...logic } = field.logic;
        return { ...field, logic: display ? { ...logic, display } : logic };
      })
    );

  const addDisplay = (field: IFlatCustomField) => {
    const source = displaySources(field, fields).at(0);
    const op = source ? builderOperators(source).at(0) : undefined;
    if (!source || !op) return;
    changeDisplay(field.id, { all: [conditionFor(source, op)] });
    setExpandedDisplays([...expandedDisplays, field.id]);
  };

  return (
    <Modal
      title={formatMessage(messages.titleForPage, { page: pageLabel(page) })}
      size={866}
      height="hug"
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      isDismissable
      data-cy="e2e-logic-modal"
    >
      <SegmentedTabs selectedKey={tab} onSelectionChange={setTab}>
        <div className={styles.toolbar}>
          <SegmentedTabList aria-label={formatMessage(messages.tabs)}>
            <SegmentedTab id="goTo" count={jumps.length}>
              {formatMessage(messages.goToTab)}
            </SegmentedTab>
            <SegmentedTab id="showHide" count={shown.length}>
              {formatMessage(messages.showAndHideTab)}
            </SegmentedTab>
          </SegmentedTabList>
          {tab === 'goTo' && (
            <Button
              variant="quiet"
              size={28}
              icon="plus-16"
              onPress={() =>
                added &&
                changeJumps(
                  [...jumps, added],
                  [
                    ...jumpCards,
                    {
                      key: Math.max(-1, ...jumpCards.map(({ key }) => key)) + 1,
                      isExpanded: true,
                    },
                  ]
                )
              }
              disabledReason={
                added
                  ? undefined
                  : formatMessage(
                      jumpSources(fields, page.id).length > 0
                        ? messages.noJumpTargets
                        : messages.noJumpSources
                    )
              }
              data-cy="e2e-logic-add-rule"
            >
              {formatMessage(messages.addRule)}
            </Button>
          )}
          {tab === 'showHide' && (
            <AddConditionMenu
              fields={fields}
              candidates={onPage}
              onAdd={addDisplay}
            />
          )}
        </div>
        <TabPanel id="goTo">
          <GoToTab
            fields={fields}
            page={page}
            jumps={jumps}
            cards={jumpCards}
            highlightedId={highlightedId}
            onChange={changeJumps}
            onCardsChange={setJumpCards}
            onPageChange={(changed) =>
              onFieldsChange((fields) =>
                fields.map((field) =>
                  field.id === changed.id ? changed : field
                )
              )
            }
          />
        </TabPanel>
        <TabPanel id="showHide">
          <ShowHideTab
            fields={fields}
            shown={shown}
            expanded={expandedDisplays}
            highlightedId={highlightedId}
            onDisplayChange={changeDisplay}
            onExpandedChange={setExpandedDisplays}
          />
        </TabPanel>
      </SegmentedTabs>
    </Modal>
  );
};

export default LogicModal;
