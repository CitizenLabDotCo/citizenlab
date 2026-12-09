import React from 'react';

import Badge from 'design-system/Badge';
import { Cell, Row } from 'design-system/Table';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdeaData } from 'api/ideas/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import { AiAttributeColumn } from '../InputManager/aiAttributes';
import AiAttributeValue from '../InputManager/AiAttributeValue';
import autoTagMessages from '../InputManager/AutoTag/messages';
import ChannelLabel from '../InputManager/ChannelLabel';
import RowTitleButton from '../InputManager/IdeaTable/RowTitleButton';
import TagChips from '../InputManager/IdeaTable/TagChips';
import LikelySpamMark from '../InputManager/LikelySpamMark';
import inputManagerMessages from '../InputManager/messages';

import { answerText } from './answers';
import { daysLeft } from './bin';
import messages from './messages';
import relativeDay from './relativeDay';
import styles from './SurveyResponseManager.module.css';
import { TagColumn } from './tagColumns';
import useAnswerLabels from './useAnswerLabels';
import useRespondentName from './useRespondentName';

interface Props {
  // Its place in the whole list.
  index: number;
  response: IIdeaData;
  columns: IFlatCustomField[];
  attributeColumns: AiAttributeColumn[];
  tagColumns: TagColumn[];
  active: boolean;
  onOpen: () => void;
}

const ResponseRow = ({
  index,
  response,
  columns,
  attributeColumns,
  tagColumns,
  active,
  onOpen,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const labels = useAnswerLabels();
  const respondent = useRespondentName(response);
  const { published_at, channel, edited_by_manager_at, restorable_until } =
    response.attributes;

  return (
    <Row
      id={response.id}
      index={index}
      textValue={respondent}
      isActive={active}
      onAction={onOpen}
      data-cy={`e2e-response-row-${response.id}`}
    >
      <Cell>
        <span className={styles.titleLine}>
          <RowTitleButton title={respondent} onOpen={onOpen} wraps />
          <LikelySpamMark idea={response} />
        </span>
      </Cell>
      <Cell tone="secondary">
        <ChannelLabel channel={channel} />
      </Cell>
      {tagColumns.map((column) => (
        <Cell key={column}>
          <TagChips
            label={formatMessage(
              column === 'autoTags'
                ? autoTagMessages.autoTags
                : inputManagerMessages.tagsColumn
            )}
            idea={response}
            source={column === 'autoTags' ? 'ai' : 'people'}
          />
        </Cell>
      ))}
      {attributeColumns.map((column) => (
        <Cell key={column} tone="secondary">
          <AiAttributeValue column={column} idea={response} />
        </Cell>
      ))}
      {columns.map((question) => {
        const answer = answerText(question, response, labels);
        return (
          <Cell key={question.key}>
            {answer ? (
              // Two lines at most; an answer cut short shows in full on hover.
              <span className={styles.answer} title={answer}>
                {answer}
              </span>
            ) : (
              <span className={styles.blankAnswer}>
                {formatMessage(messages.noAnswer)}
              </span>
            )}
          </Cell>
        );
      })}
      <Cell tone="secondary">
        <span className={styles.submitted}>
          <span className={styles.date}>
            {published_at && relativeDay(new Date(published_at), locale)}
          </span>
          {edited_by_manager_at && (
            <Badge use="note">{formatMessage(messages.edited)}</Badge>
          )}
          {restorable_until && (
            <Badge use="note">
              {formatMessage(messages.daysLeft, {
                days: daysLeft(restorable_until),
              })}
            </Badge>
          )}
        </span>
      </Cell>
    </Row>
  );
};

export default ResponseRow;
