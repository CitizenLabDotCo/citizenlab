import React from 'react';

import { Cell, Row } from 'design-system/Table';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdeaData } from 'api/ideas/types';

import useLocale from 'hooks/useLocale';

import { timeAgo } from 'utils/dateUtils';

import ChannelLabel from '../InputManager/ChannelLabel';
import RowTitleButton from '../InputManager/IdeaTable/RowTitleButton';

import { answerText } from './answers';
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
  const locale = useLocale();
  const labels = useAnswerLabels();
  const respondent = useRespondentName(response);
  const { published_at, channel } = response.attributes;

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
      </Cell>
      <Cell tone="secondary">
        <span className={styles.date}>
          {published_at && timeAgo(Date.parse(published_at), locale)}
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
