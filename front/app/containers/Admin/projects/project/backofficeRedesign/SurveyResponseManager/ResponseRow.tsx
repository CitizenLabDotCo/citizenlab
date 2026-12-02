import React from 'react';

import Badge from 'design-system/Badge';
import { Cell, Row } from 'design-system/Table';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdeaData } from 'api/ideas/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import ChannelLabel from '../InputManager/ChannelLabel';
import RowTitleButton from '../InputManager/IdeaTable/RowTitleButton';
import LikelySpamMark from '../InputManager/LikelySpamMark';

import { answerText } from './answers';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';
import useAnswerLabels from './useAnswerLabels';
import useRespondentName from './useRespondentName';

interface Props {
  response: IIdeaData;
  columns: IFlatCustomField[];
  active: boolean;
  onOpen: () => void;
}

const ResponseRow = ({ response, columns, active, onOpen }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const labels = useAnswerLabels();
  const respondent = useRespondentName(response);
  const { published_at, channel, edited_by_manager_at } = response.attributes;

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
        </span>
      </Cell>
      <Cell tone="secondary">
        <ChannelLabel channel={channel} />
      </Cell>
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
