import React from 'react';

import AnswerMeta from 'design-system/AnswerMeta';

import { useIntl } from 'utils/cl-intl';

import AnswerText from './AnswerText';
import styles from './AskAi.module.css';
import { citedIds } from './citations';
import CopyAnswerButton from './CopyAnswerButton';
import Disclaimer from './Disclaimer';
import messages from './messages';
import Sources from './Sources';
import useAnswerTime from './useAnswerTime';
import useNouns from './useNouns';

interface Props {
  // Cites inputs as `[<input id>]`, without quotes.
  answer: string;
  inputsCount: number;
  madeAt: string;
  // Cited inputs deleted since: their chips stay, greyed, and do not open.
  deletedIds: string[];
  countLabel: (count: number) => string;
  inputTerm: string;
  openInputId: string | undefined;
  onOpenCitation: (inputIds: string[], inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
}

// An answer or summary made in AI analysis: its text with each cited input as
// a numbered chip, its sources, what it read and when. It can only be copied.
const MovedAnswer = ({
  answer,
  inputsCount,
  madeAt,
  deletedIds,
  countLabel,
  inputTerm,
  openInputId,
  onOpenCitation,
  onShowInputs,
}: Props) => {
  const { formatMessage } = useIntl();
  const { noun, nouns } = useNouns(inputTerm);
  const { time, fullTime } = useAnswerTime(madeAt);

  const cited = citedIds(answer);
  // A deleted input does not open, so moving between sources skips it.
  const openable = cited.filter((id) => !deletedIds.includes(id));
  const openCitation = (inputId: string) => onOpenCitation(openable, inputId);
  const deletedReason = formatMessage(messages.inputDeleted, { inputTerm });

  return (
    <>
      <Disclaimer nouns={nouns} />
      <div className={styles.answerBlock}>
        <AnswerText
          answer={answer}
          citations={{
            citedIds: cited,
            quotes: {},
            deletedIds,
            deletedReason,
            noun,
            openInputId,
            onOpenCitation: openCitation,
          }}
        />
        <Sources
          citedIds={cited}
          deletedIds={deletedIds}
          deletedReason={deletedReason}
          onOpenCitation={openCitation}
          onShowInputs={onShowInputs}
        />
        <div className={styles.meta}>
          <AnswerMeta
            read={formatMessage(messages.movedRead, {
              countLabel: countLabel(inputsCount),
            })}
            readTooltip={formatMessage(messages.movedReadTooltip, { nouns })}
            time={time}
            timeTooltip={fullTime}
          >
            <CopyAnswerButton answer={answer} />
          </AnswerMeta>
        </div>
      </div>
    </>
  );
};

export default MovedAnswer;
