import React, { useState } from 'react';

import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import Modal from 'design-system/Modal';
import SegmentedTabs, {
  SegmentedTab,
  SegmentedTabList,
} from 'design-system/SegmentedTabs';
import Select from 'design-system/Select';
import { TabPanel } from 'design-system/Tabs';
import { Key } from 'design-system/types';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import {
  displayOperators,
  displaySources,
} from 'components/FormBuilder/displayConditions';
import {
  jumpSources,
  jumpsOf,
  leafFor,
  newJump,
  pageQuestions,
  setJumps,
  usesQuestion,
} from 'components/FormBuilder/edit/jumps';

import { useIntl } from 'utils/cl-intl';
import { Jump, Leaf } from 'utils/formLogic/types';

import AddConditionMenu from './AddConditionMenu';
import GoToTab from './GoToTab';
import styles from './LogicModal.module.css';
import messages from './messages';
import ShowHideTab from './ShowHideTab';
import useLogicLabels from './useLogicLabels';

// The page the modal shows, and the question it was opened from.
export type LogicModalTarget = { pageId: string; questionId?: string };

const NO_HIGHLIGHT = 'none';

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
  const localize = useLocalize();
  const { pageLabel } = useLogicLabels(fields);
  const page = fields.find(({ id }) => id === target.pageId);
  const jumps = page ? jumpsOf(page) : [];
  const questions = page ? pageQuestions(fields, page.id) : [];
  const onPage = page ? [page, ...questions] : [];
  const shown = onPage.filter(({ logic }) => logic.display);

  const openFor = (questionId: string | undefined) =>
    jumps.map((jump) => !!questionId && usesQuestion(jump, questionId));
  const shownFor = (questionId: string | undefined) =>
    shown.filter(({ id }) => id === questionId).map(({ id }) => id);

  // Starts on Show and hide only when that is all the logic there is about
  // what it was opened from.
  const [tab, setTab] = useState<Key>(() => {
    const id = target.questionId;
    const hasJumps = id
      ? openFor(id).some(Boolean)
      : jumps.length > 0 || !!page?.logic.next;
    const hasDisplay = id ? shownFor(id).length > 0 : shown.length > 0;
    return !hasJumps && hasDisplay ? 'showHide' : 'goTo';
  });
  const [highlightedId, setHighlightedId] = useState(target.questionId);
  const [expandedJumps, setExpandedJumps] = useState(() =>
    openFor(target.questionId)
  );
  const [expandedDisplays, setExpandedDisplays] = useState(() =>
    shownFor(target.questionId)
  );

  if (!page) return null;

  const added = newJump(fields, page.id);

  const changeJumps = (changed: Jump[], expanded: boolean[]) => {
    onFieldsChange((fields) => setJumps(fields, page.id, changed));
    setExpandedJumps(expanded);
  };

  const changeDisplay = (fieldId: string, display: Leaf | undefined) =>
    onFieldsChange((fields) =>
      fields.map((field) => {
        if (field.id !== fieldId) return field;
        const { display: _, ...logic } = field.logic;
        return { ...field, logic: display ? { ...logic, display } : logic };
      })
    );

  const addDisplay = (field: IFlatCustomField) => {
    const source = displaySources(field, fields).at(0);
    const op = source ? displayOperators(source).at(0) : undefined;
    if (!source || !op) return;
    changeDisplay(field.id, leafFor(source, op));
    setExpandedDisplays([...expandedDisplays, field.id]);
  };

  const highlight = (questionId: string | undefined) => {
    setHighlightedId(questionId);
    setExpandedJumps(openFor(questionId));
    setExpandedDisplays(shownFor(questionId));
  };

  return (
    <Modal
      title={
        <span className={styles.modalTitle}>
          {formatMessage(messages.title)}
          <span className={styles.modalSubtitle}>{pageLabel(page)}</span>
        </span>
      }
      size={760}
      height="hug"
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      isDismissable
      data-cy="e2e-logic-modal"
    >
      <SegmentedTabs selectedKey={tab} onSelectionChange={setTab}>
        <div className={styles.toolbar}>
          <SegmentedTabList aria-label={formatMessage(messages.tabs)}>
            <SegmentedTab id="goTo">
              {formatMessage(messages.goToTab, { count: jumps.length })}
            </SegmentedTab>
            <SegmentedTab id="showHide">
              {formatMessage(messages.showAndHideTab, { count: shown.length })}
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
                  [...jumps.map((_, i) => !!expandedJumps[i]), true]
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
        {questions.length > 0 && (
          <div className={styles.highlightRow}>
            <Select
              layout="pill"
              label={formatMessage(messages.highlightQuestion)}
              value={highlightedId ?? NO_HIGHLIGHT}
              onChange={(key) =>
                highlight(
                  typeof key === 'string' && key !== NO_HIGHLIGHT
                    ? key
                    : undefined
                )
              }
              data-cy="e2e-logic-highlight"
            >
              <ListBoxOption id={NO_HIGHLIGHT}>
                {formatMessage(messages.noHighlight)}
              </ListBoxOption>
              {questions.map((question) => (
                <ListBoxOption key={question.id} id={question.id}>
                  {localize(question.title_multiloc)}
                </ListBoxOption>
              ))}
            </Select>
          </div>
        )}
        <TabPanel id="goTo">
          <GoToTab
            fields={fields}
            page={page}
            jumps={jumps}
            expanded={expandedJumps}
            highlightedId={highlightedId}
            onChange={changeJumps}
            onExpandedChange={setExpandedJumps}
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
