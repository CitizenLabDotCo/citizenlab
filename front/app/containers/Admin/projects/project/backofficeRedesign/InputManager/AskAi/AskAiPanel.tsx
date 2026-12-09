import React, { ReactNode, useEffect, useRef, useState } from 'react';

import ChatComposer from 'design-system/ChatComposer';
import Icon from 'design-system/Icon';
import InlineStatus from 'design-system/InlineStatus';
import ResizeHandle from 'design-system/ResizeHandle';
import UnstyledButton from 'design-system/UnstyledButton';

import usePhaseChats from 'api/phase_chats/usePhaseChats';
import useRestoreChat from 'api/phase_chats/useRestoreChat';
import usePhaseQuestionPreCheck from 'api/phase_question_pre_check/usePhaseQuestionPreCheck';
import { isPending } from 'api/phase_questions/types';
import useAskPhaseQuestion from 'api/phase_questions/useAskPhaseQuestion';
import usePhaseQuestions from 'api/phase_questions/usePhaseQuestions';
import useRegeneratePhaseQuestion from 'api/phase_questions/useRegeneratePhaseQuestion';
import { InputTerm } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import ChatHeader from './ChatHeader';
import CitedInputPane from './CitedInputPane';
import ComposerFiles from './ComposerFiles';
import errorCode from './errorCode';
import isConnectionError from './isConnectionError';
import messages from './messages';
import { ACCEPTED_EXTENSIONS } from './questionFiles';
import QuestionTurn from './QuestionTurn';
import { nextScope, scopeFilters, ScopeSources } from './scope';
import ScopeMenu from './ScopeMenu';
import StatusLine from './StatusLine';
import { AskAi } from './useAskAi';
import useNouns from './useNouns';
import { MAX_WIDTH, MIN_WIDTH } from './usePanelWidth';
import useQuestionFiles from './useQuestionFiles';

// What a new chat suggests asking: about the rows ticked in the list, about a
// survey's responses, or about the inputs of the phase.
const suggestionsFor = (inputTerm: string, selectedCount: number) =>
  selectedCount > 0
    ? [
        messages.suggestionSelectedSummary,
        messages.suggestionSelectedAsk,
        messages.suggestionSelectedWho,
      ]
    : inputTerm === 'response'
    ? [
        messages.suggestionSurveySummary,
        messages.suggestionSurveySafety,
        messages.suggestionSurveyWho,
      ]
    : [
        messages.suggestionNature,
        messages.suggestionWho,
        messages.suggestionSummary2,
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
  // The noun of the inputs, for sentences without a count.
  inputTerm: InputTerm;
  // False when the plan has AI analysis but not questions.
  canAsk: boolean;
  // Draws a cited input, opened from the chat, with the words the answer
  // quotes from it.
  renderInput: (inputId: string, quote: string | undefined) => ReactNode;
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
  inputTerm,
  canAsk,
  renderInput,
  onManageInput,
  onShowInputs,
}: Props) => {
  const { formatMessage } = useIntl();
  const { state, dispatch, width, setWidth } = askAi;
  const { data: questions, isError: isChatGone } = usePhaseQuestions(
    phaseId,
    state.chatId
  );
  const { data: chats } = usePhaseChats(phaseId, { enabled: canAsk });
  const restoreChat = useRestoreChat();
  const ask = useAskPhaseQuestion();
  const regenerate = useRegeneratePhaseQuestion();
  const [draft, setDraft] = useState('');
  const questionFiles = useQuestionFiles(phaseId);
  const fileIds = questionFiles.readyIds.length
    ? questionFiles.readyIds
    : undefined;
  const bodyRef = useRef<HTMLDivElement>(null);
  const { nouns } = useNouns(inputTerm);

  // A chat deleted elsewhere shows as a new chat.
  const chatId = isChatGone ? undefined : state.chatId;
  const currentChat = chats?.data.find((item) => item.id === chatId);
  const turns = chatId ? questions?.data ?? [] : [];
  const lastTurn = turns.at(-1);
  const scope = nextScope(
    state.pickedScope,
    turns.length > 0,
    scopeSources.selectedIds
  );
  const filters = scopeFilters(scope, scopeSources);
  const { citation, isExpanded, deletedChat } = state;
  const showsPaneOnly = !!citation && !isExpanded;

  const { data: preCheck } = usePhaseQuestionPreCheck(
    { phaseId, chatId, filters, fileIds },
    { enabled: canAsk }
  );
  const scopeCounts = {
    listed: listedCount,
    all: allCount,
    selected: scopeSources.selectedIds.length,
    chat: lastTurn?.attributes.inputs_count,
  };
  const askCode = ask.error ? errorCode(ask.error) : undefined;
  // The check of the current scope wins over a refusal of an earlier one.
  const checked = preCheck?.data.attributes;
  const isZero = checked
    ? checked.inputs_count === 0
    : (scope === 'list' ? scopeCounts.listed : scopeCounts[scope]) === 0 ||
      askCode === 'no_inputs';
  const isTooMany = checked ? !checked.fits : askCode === 'too_many_inputs';
  const isFilesTooLong = checked
    ? checked.fits && !checked.files_fit
    : askCode === 'files_too_large';
  const isAnswering =
    ask.isPending ||
    regenerate.isPending ||
    turns.some((turn) => isPending(turn.attributes.status));

  // Said under the composer while nothing in scope can be read.
  const note = isZero
    ? formatMessage(messages.nothingToRead, { inputTerm })
    : isTooMany
    ? formatMessage(messages.tooMany, { inputTerm })
    : isFilesTooLong
    ? formatMessage(messages.filesTooLong)
    : undefined;
  const lockedMessage = canAsk
    ? undefined
    : formatMessage(messages.questionsLocked);
  // Sending waits for the answer, then for the files to upload.
  const pendingReason = isAnswering
    ? formatMessage(messages.waitForAnswer)
    : questionFiles.isUploading
    ? formatMessage(messages.waitForFiles)
    : undefined;
  const askDisabledReason = lockedMessage ?? (pendingReason || note);

  // Keeps the latest question in view as questions are added.
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [turns.length, showsPaneOnly]);

  const askWith = (variables: Parameters<typeof ask.mutate>[0]) =>
    ask.mutate(variables, {
      onSuccess: (asked) => {
        setDraft('');
        questionFiles.clear();
        const askedChatId = asked.data.relationships.chat.data?.id;
        if (askedChatId) dispatch({ type: 'asked', chatId: askedChatId });
      },
    });

  const send = (question: string) => {
    if (askDisabledReason) return;
    askWith({ phaseId, question, chatId, filters, fileIds });
  };

  // A request that failed before AI could answer, said in the thread. The
  // question stays in the composer.
  const askedWith = ask.variables;
  const regeneratedWith = regenerate.variables;
  const askFailed =
    ask.isError &&
    askCode !== 'no_inputs' &&
    askCode !== 'too_many_inputs' &&
    askCode !== 'files_too_large';
  const failure =
    askFailed && askedWith
      ? { error: ask.error, retry: () => askWith(askedWith) }
      : regenerate.isError && regeneratedWith
      ? {
          error: regenerate.error,
          retry: () => regenerate.mutate(regeneratedWith),
        }
      : undefined;

  const pane = citation && (
    <CitedInputPane
      citation={citation}
      inputTerm={inputTerm}
      isBesideChat={isExpanded}
      renderInput={renderInput}
      onMove={(step) => dispatch({ type: 'moveCitation', step })}
      onClose={() => dispatch({ type: 'closeCitation' })}
      onManage={onManageInput}
    />
  );

  const suggestions = suggestionsFor(
    inputTerm,
    scopeSources.selectedIds.length
  ).map((suggestion) =>
    formatMessage(suggestion, {
      nouns,
      count: scopeSources.selectedIds.length,
    })
  );

  const deletedLine = deletedChat && (
    <InlineStatus
      message={formatMessage(messages.chatDeleted, {
        name: deletedChat.name,
      })}
      action={{
        label: formatMessage(messages.undo),
        onPress: () =>
          restoreChat.mutate(deletedChat.id, {
            onSuccess: () =>
              dispatch({ type: 'restored', chatId: deletedChat.id }),
          }),
      }}
    />
  );

  const composer = (place: 'conversation' | 'firstView') => (
    <ChatComposer
      aria-label={formatMessage(messages.questionLabel)}
      value={draft}
      onChange={setDraft}
      onSend={send}
      sendLabel={formatMessage(messages.send)}
      placeholder={formatMessage(messages.questionPlaceholder2, { nouns })}
      place={place}
      isPending={!!pendingReason}
      pendingReason={pendingReason}
      note={note}
      lockedMessage={lockedMessage}
      canSendWithoutText={!!fileIds}
      attachments={
        questionFiles.files.length > 0 && (
          <ComposerFiles
            files={questionFiles.files}
            onRemove={questionFiles.remove}
          />
        )
      }
      attach={{
        label: formatMessage(messages.addFiles),
        acceptedFileTypes: ACCEPTED_EXTENSIONS,
        onSelect: questionFiles.add,
        disabledReason: questionFiles.isFull
          ? formatMessage(messages.filesFull)
          : undefined,
      }}
      header={
        <ScopeMenu
          scope={scope}
          counts={scopeCounts}
          isFiltered={isFiltered}
          phaseTitle={phaseTitle}
          countLabel={countLabel}
          nouns={nouns}
          onPick={(picked) =>
            dispatch({
              type: 'pickScope',
              scope: {
                scope: picked,
                selectedIds: scopeSources.selectedIds,
              },
            })
          }
        />
      }
    />
  );

  // A new chat: the title, the composer and the suggestions in the middle of
  // the panel, over the assistant's soft glow.
  const firstView = (
    <div className={styles.firstView}>
      {deletedLine}
      <h3 className={styles.emptyTitle}>
        {formatMessage(messages.emptyTitle)}
      </h3>
      <div className={styles.firstComposer}>{composer('firstView')}</div>
      <div className={styles.suggestionsBlock}>
        <p className={styles.suggestionsLabel}>
          {formatMessage(messages.suggestions)}
        </p>
        <ul className={styles.suggestions}>
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <UnstyledButton
                className={styles.suggestion}
                onPress={() => send(suggestion)}
                disabledReason={askDisabledReason}
              >
                <Icon name="corner-down-right-16" />
                {suggestion}
              </UnstyledButton>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  const chat =
    turns.length === 0 && !failure ? (
      <div className={styles.chat}>{firstView}</div>
    ) : (
      <div className={styles.chat}>
        <div className={styles.body} ref={bodyRef}>
          <div className={styles.thread}>
            {deletedLine}
            {turns.map((question) => (
              <QuestionTurn
                key={question.id}
                phaseId={phaseId}
                question={question}
                isLast={question.id === lastTurn?.id}
                askDisabledReason={askDisabledReason}
                allCount={allCount}
                countLabel={countLabel}
                inputTerm={inputTerm}
                openInputId={
                  citation ? citation.inputIds[citation.index] : undefined
                }
                onOpenCitation={(inputIds, inputId, quotes) =>
                  dispatch({
                    type: 'openCitation',
                    inputIds,
                    inputId,
                    quotes,
                  })
                }
                onShowInputs={onShowInputs}
                onAsk={send}
                onRetry={() => regenerate.mutate({ phaseId, id: question.id })}
                onUpdate={() =>
                  regenerate.mutate({
                    phaseId,
                    id: question.id,
                    updateInputs: true,
                  })
                }
                isRetrying={
                  regenerate.isPending && regeneratedWith?.id === question.id
                }
              />
            ))}
            {failure && (
              <div className={styles.answerBlock}>
                <p className={styles.answer}>
                  {formatMessage(
                    isConnectionError(failure.error)
                      ? messages.connectionLost
                      : messages.answerFailed
                  )}
                </p>
                <StatusLine
                  action={{
                    label: formatMessage(messages.tryAgain),
                    onPress: failure.retry,
                  }}
                />
              </div>
            )}
          </div>
        </div>
        <div className={styles.composer}>
          <div className={styles.composerWidth}>{composer('conversation')}</div>
        </div>
      </div>
    );

  return (
    <section
      className={styles.panel}
      aria-label={formatMessage(messages.askAi)}
      data-expanded={isExpanded || undefined}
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
      <ChatHeader askAi={askAi} chat={currentChat} />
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
