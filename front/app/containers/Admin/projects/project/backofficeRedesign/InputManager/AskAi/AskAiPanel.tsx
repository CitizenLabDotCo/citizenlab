import React, { ReactNode, useEffect, useRef, useState } from 'react';

import ChatComposer from 'design-system/ChatComposer';
import Icon from 'design-system/Icon';
import IconButton from 'design-system/IconButton';
import ResizeHandle from 'design-system/ResizeHandle';
import UnstyledButton from 'design-system/UnstyledButton';

import useAskPhaseQuestion from 'api/phase_questions/useAskPhaseQuestion';
import usePhaseQuestions from 'api/phase_questions/usePhaseQuestions';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import ChatMenu from './ChatMenu';
import CitedInputPane from './CitedInputPane';
import errorCode from './errorCode';
import messages from './messages';
import QuestionTurn from './QuestionTurn';
import { nextScope, scopeFilters, ScopeSources } from './scope';
import ScopeMenu from './ScopeMenu';
import { AskAi } from './useAskAi';
import { MAX_WIDTH, MIN_WIDTH } from './usePanelWidth';

const SUGGESTIONS = [
  messages.suggestionCommon,
  messages.suggestionDisagree,
  messages.suggestionSummary,
];

interface Props {
  phaseId: string;
  phaseTitle: string;
  askAi: AskAi;
  scopeSources: ScopeSources;
  listedCount: number | undefined;
  allCount: number | undefined;
  isFiltered: boolean;
  countLabel: (count: number) => string;
  // Draws a cited input, opened from the chat.
  renderInput: (inputId: string) => ReactNode;
  // Opens an input where it is managed: the manager's side panel.
  onManageInput: (inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
}

// A chat with AI about the inputs of the phase, beside the list or over it
// when expanded. Each answer cites the inputs it is based on.
const AskAiPanel = ({
  phaseId,
  phaseTitle,
  askAi,
  scopeSources,
  listedCount,
  allCount,
  isFiltered,
  countLabel,
  renderInput,
  onManageInput,
  onShowInputs,
}: Props) => {
  const { formatMessage } = useIntl();
  const { state, dispatch, width, setWidth } = askAi;
  const { data: questions } = usePhaseQuestions(phaseId, state.chatId);
  const ask = useAskPhaseQuestion();
  const [draft, setDraft] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);

  const turns = state.chatId ? questions?.data ?? [] : [];
  const lastTurn = turns.at(-1);
  const scope = nextScope(state.pickedScope, turns.length > 0);
  const askError = ask.error ? errorCode(ask.error) ?? 'unknown' : undefined;
  const { citation, isExpanded } = state;
  const showsPaneOnly = !!citation && !isExpanded;

  // Keeps the latest question in view as questions are added.
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [turns.length, showsPaneOnly]);

  const send = (question: string) => {
    if (ask.isPending) return;

    ask.mutate(
      {
        phaseId,
        question,
        chatId: state.chatId,
        filters: scopeFilters(scope, scopeSources),
      },
      {
        onSuccess: (asked) => {
          setDraft('');
          const chatId = asked.data.relationships.chat.data?.id;
          if (chatId) dispatch({ type: 'asked', chatId });
        },
      }
    );
  };

  const pane = citation && (
    <CitedInputPane
      citation={citation}
      isBesideChat={isExpanded}
      renderInput={renderInput}
      onMove={(step) => dispatch({ type: 'moveCitation', step })}
      onClose={() => dispatch({ type: 'closeCitation' })}
      onManage={onManageInput}
    />
  );

  const chat = (
    <div className={styles.chat}>
      <div className={styles.body} ref={bodyRef}>
        <div className={styles.thread}>
          {turns.length === 0 ? (
            <div className={styles.empty}>
              <h3 className={styles.emptyTitle}>
                {formatMessage(messages.emptyTitle)}
              </h3>
              <p className={styles.suggestionsLabel}>
                {formatMessage(messages.suggestions)}
              </p>
              <ul className={styles.suggestions}>
                {SUGGESTIONS.map((suggestion) => (
                  <li key={suggestion.id}>
                    <UnstyledButton
                      className={styles.suggestion}
                      onPress={() => send(formatMessage(suggestion))}
                      isDisabled={ask.isPending}
                    >
                      <Icon name="arrow-right-16" />
                      {formatMessage(suggestion)}
                    </UnstyledButton>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            turns.map((question) => (
              <QuestionTurn
                key={question.id}
                phaseId={phaseId}
                question={question}
                isLast={question.id === lastTurn?.id}
                isAsking={ask.isPending}
                countLabel={countLabel}
                onOpenCitation={(inputIds, inputId) =>
                  dispatch({ type: 'openCitation', inputIds, inputId })
                }
                onShowInputs={onShowInputs}
                onAsk={send}
              />
            ))
          )}
        </div>
      </div>
      <div className={styles.composer}>
        <div className={styles.thread}>
          <ChatComposer
            aria-label={formatMessage(messages.questionLabel)}
            value={draft}
            onChange={setDraft}
            onSend={send}
            sendLabel={formatMessage(messages.send)}
            placeholder={formatMessage(messages.questionPlaceholder)}
            isPending={ask.isPending}
            isInvalid={!!askError}
            errorMessage={
              askError &&
              formatMessage(
                askError === 'no_inputs'
                  ? messages.noInputs
                  : messages.askFailed
              )
            }
            header={
              <ScopeMenu
                scope={scope}
                counts={{
                  listed: listedCount,
                  all: allCount,
                  selected: scopeSources.selectedIds.length,
                  chat: lastTurn?.attributes.inputs_count,
                }}
                isFiltered={isFiltered}
                phaseTitle={phaseTitle}
                countLabel={countLabel}
                onPick={(picked) =>
                  dispatch({ type: 'pickScope', scope: picked })
                }
              />
            }
          />
          <p className={styles.disclaimer}>
            {formatMessage(messages.disclaimer2)}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className={styles.panel}
      aria-label={formatMessage(messages.askAi)}
    >
      {!isExpanded && (
        <ResizeHandle
          aria-label={formatMessage(messages.resize)}
          value={width}
          min={MIN_WIDTH}
          max={MAX_WIDTH}
          onChange={setWidth}
        />
      )}
      <div className={styles.header}>
        <ChatMenu
          phaseId={phaseId}
          chatId={state.chatId}
          onOpenChat={(chatId) => dispatch({ type: 'openChat', chatId })}
        />
        <span className={styles.spacer} />
        <IconButton
          icon="minus-16"
          aria-label={formatMessage(messages.minimise)}
          onPress={() => dispatch({ type: 'minimise' })}
        />
        <IconButton
          icon={isExpanded ? 'minimize-2-16' : 'maximize-2-16'}
          aria-label={formatMessage(
            isExpanded ? messages.exitExpand : messages.expand
          )}
          onPress={() => dispatch({ type: 'toggleExpanded' })}
        />
        <IconButton
          icon="x-16"
          aria-label={formatMessage(messages.closeChat)}
          onPress={() => dispatch({ type: 'close' })}
        />
      </div>
      {showsPaneOnly ? (
        pane
      ) : (
        <div className={styles.content}>
          {chat}
          {pane}
        </div>
      )}
    </section>
  );
};

export default AskAiPanel;
