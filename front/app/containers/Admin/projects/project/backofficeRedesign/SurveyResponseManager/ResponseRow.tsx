import React from 'react';

import Badge from 'design-system/Badge';
import { Cell, Row } from 'design-system/Table';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdeaData } from 'api/ideas/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import { AiAttributeColumn } from '../InputManager/aiAttributes';
import AiAttributeValue from '../InputManager/AiAttributeValue';
import AutoTagList from '../InputManager/AutoTag/AutoTagList';
import autoTagMessages from '../InputManager/AutoTag/messages';
import ChannelLabel from '../InputManager/ChannelLabel';
import RowTitleButton from '../InputManager/IdeaTable/RowTitleButton';
import TagChips from '../InputManager/IdeaTable/TagChips';
import LikelySpamMark from '../InputManager/LikelySpamMark';
import inputManagerMessages from '../InputManager/messages';
import { manualTopicIds } from '../InputManager/utils';

import { answerText } from './answers';
import { daysLeft } from './bin';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';
import useAnswerLabels from './useAnswerLabels';
import useRespondentName from './useRespondentName';

interface Props {
  response: IIdeaData;
  columns: IFlatCustomField[];
  attributeColumns: AiAttributeColumn[];
  /** The project's tag names, by id. */
  tagLabels: Map<string, string>;
  active: boolean;
  onOpen: () => void;
}

const ResponseRow = ({
  response,
  columns,
  attributeColumns,
  tagLabels,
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
      textValue={respondent}
      isActive={active}
      onAction={onOpen}
      data-cy={`e2e-response-row-${response.id}`}
    >
      <Cell>
        <RowTitleButton title={respondent} onOpen={onOpen} />
        <LikelySpamMark idea={response} />
      </Cell>
      <Cell tone="secondary">
        <span className={styles.submitted}>
          <span className={styles.date}>
            {published_at && timeAgo(Date.parse(published_at), locale)}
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
      <Cell tone="secondary">
        <ChannelLabel channel={channel} />
      </Cell>
      <Cell>
        <TagChips
          label={formatMessage(inputManagerMessages.tagsColumn)}
          labels={manualTopicIds(response).flatMap(
            (id) => tagLabels.get(id) ?? []
          )}
        />
      </Cell>
      <Cell>
        <AutoTagList
          idea={response}
          label={formatMessage(autoTagMessages.autoTags)}
        />
      </Cell>
      {attributeColumns.map((column) => (
        <Cell key={column} tone="secondary">
          <AiAttributeValue column={column} idea={response} />
        </Cell>
      ))}
      {columns.map((question) => (
        <Cell key={question.key}>
          <span className={styles.answer}>
            {answerText(question, response, labels)}
          </span>
        </Cell>
      ))}
    </Row>
  );
};

export default ResponseRow;
