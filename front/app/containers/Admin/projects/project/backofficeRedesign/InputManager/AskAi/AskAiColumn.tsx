import React, { useEffect, useRef, useState } from 'react';

import Button from 'design-system/Button';
import Icon from 'design-system/Icon';
import IconButton from 'design-system/IconButton';
import TextArea from 'design-system/TextArea';
import UnstyledButton from 'design-system/UnstyledButton';

import { IIdeaQueryParameters } from 'api/ideas/types';
import useAskPhaseQuestion from 'api/phase_questions/useAskPhaseQuestion';
import usePhaseQuestions from 'api/phase_questions/usePhaseQuestions';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import QuestionTurn from './QuestionTurn';
import 'design-system/tokens.css';

// Matches the backend: AI reads at most this many inputs, the most recent ones.
const MAX_INPUTS = 500;

const SUGGESTIONS = [
  messages.suggestionCommon,
  messages.suggestionDisagree,
  messages.suggestionSummary,
];

// The error code of a refused question. A network failure has no error body,
// so the body is checked before it is read.
const errorCode = (error: unknown) => {
  if (typeof error !== 'object' || error === null || !('errors' in error)) {
    return undefined;
  }
  const { errors } = error;
  if (typeof errors !== 'object' || errors === null || !('base' in errors)) {
    return undefined;
  }
  const { base } = errors;
  if (!Array.isArray(base)) return undefined;

  const [first]: unknown[] = base;
  return typeof first === 'object' &&
    first !== null &&
    'error' in first &&
    typeof first.error === 'string'
    ? first.error
    : undefined;
};

interface Props {
  phaseId: string;
  // The parameters the list is shown with: AI reads the same inputs.
  filters: IIdeaQueryParameters<string | string[]>;
  listedCount: number;
  isFiltered: boolean;
  countLabel: (count: number) => string;
  onOpenInput: (inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
  onClose: () => void;
}

// A chat beside the list: questions to AI about the listed inputs, with the
// phase's earlier questions above them.
const AskAiColumn = ({
  phaseId,
  filters,
  listedCount,
  isFiltered,
  countLabel,
  onOpenInput,
  onShowInputs,
  onClose,
}: Props) => {
  const { formatMessage } = useIntl();
  const { data: questions } = usePhaseQuestions(phaseId);
  const ask = useAskPhaseQuestion();
  const [draft, setDraft] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);

  const askedCount = questions?.data.length ?? 0;
  const askError = ask.error ? errorCode(ask.error) ?? 'unknown' : undefined;

  // Keeps the latest question in view as questions are added.
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [askedCount]);

  const send = (question: string) => {
    const text = question.trim();
    if (!text || ask.isPending) return;

    ask.mutate(
      { phaseId, question: text, filters },
      { onSuccess: () => setDraft('') }
    );
  };

  return (
    <section
      className={styles.column}
      aria-label={formatMessage(messages.askAi)}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>
          <Icon name="sparkles-16" />
          {formatMessage(messages.askAi)}
        </h2>
        <IconButton
          icon="x-16"
          aria-label={formatMessage(messages.close)}
          onPress={onClose}
        />
      </div>
      <div className={styles.scope}>
        <span>
          {formatMessage(
            isFiltered ? messages.scopeFiltered : messages.scopeAll,
            { countLabel: countLabel(listedCount) }
          )}
        </span>
        {listedCount > MAX_INPUTS && (
          <span>
            {formatMessage(messages.scopeCapped, { max: MAX_INPUTS })}
          </span>
        )}
      </div>
      <div className={styles.body} ref={bodyRef}>
        {askedCount === 0 ? (
          <>
            <p className={styles.intro}>
              {formatMessage(messages.intro, {
                countLabel: countLabel(listedCount),
              })}
            </p>
            <div className={styles.suggestions}>
              {SUGGESTIONS.map((suggestion) => (
                <UnstyledButton
                  key={suggestion.id}
                  className={styles.suggestion}
                  onPress={() => send(formatMessage(suggestion))}
                  isDisabled={ask.isPending}
                >
                  <Icon name="sparkles-16" />
                  {formatMessage(suggestion)}
                </UnstyledButton>
              ))}
            </div>
          </>
        ) : (
          questions?.data.map((question) => (
            <QuestionTurn
              key={question.id}
              phaseId={phaseId}
              question={question}
              countLabel={countLabel}
              onOpenInput={onOpenInput}
              onShowInputs={onShowInputs}
            />
          ))
        )}
      </div>
      <form
        className={styles.footer}
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <TextArea
          label={formatMessage(messages.questionLabel)}
          value={draft}
          onChange={setDraft}
          isInvalid={!!askError}
          errorMessage={
            askError &&
            formatMessage(
              askError === 'no_inputs' ? messages.noInputs : messages.askFailed
            )
          }
        />
        <div className={styles.send}>
          <Button
            type="submit"
            variant="primary"
            size={28}
            isPending={ask.isPending}
            isDisabled={!draft.trim()}
          >
            {formatMessage(messages.ask)}
          </Button>
        </div>
        <p className={styles.disclaimer}>
          {formatMessage(messages.disclaimer)}
        </p>
      </form>
    </section>
  );
};

export default AskAiColumn;
