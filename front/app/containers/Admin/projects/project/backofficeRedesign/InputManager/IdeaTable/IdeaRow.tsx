import React from 'react';

import { Cell, Row } from 'design-system/Table';

import useIdeaImage from 'api/idea_images/useIdeaImage';
import { IIdeaStatusData } from 'api/idea_statuses/types';
import { IIdeaData } from 'api/ideas/types';

import useLocalize from 'hooks/useLocalize';

import { ColumnKey } from '../columns';
import LikelySpamMark from '../LikelySpamMark';

import IdeaCell from './IdeaCell';
import styles from './IdeaTable.module.css';
import RowTitleButton from './RowTitleButton';

interface Props {
  // Its place in the whole list.
  index: number;
  idea: IIdeaData;
  columns: ColumnKey[];
  statuses: IIdeaStatusData[];
  tagLabels: Map<string, string>;
  autoTagLabels: Map<string, string[]>;
  active: boolean;
  leadingVoteCount?: number;
  onOpen: () => void;
}

const IdeaRow = ({
  index,
  idea,
  columns,
  statuses,
  tagLabels,
  autoTagLabels,
  active,
  leadingVoteCount,
  onOpen,
}: Props) => {
  const localize = useLocalize();
  const { attributes, relationships } = idea;
  const status = statuses.find(
    (status) => status.id === relationships.idea_status.data?.id
  );
  const title = localize(attributes.title_multiloc);
  const imageId = relationships.idea_images.data?.[0]?.id;
  const { data: image } = useIdeaImage(idea.id, imageId);
  const thumbnail = image?.data.attributes.versions.small;

  return (
    <Row
      id={idea.id}
      index={index}
      textValue={title}
      isActive={active}
      onAction={onOpen}
      data-cy={`e2e-idea-row-${idea.id}`}
    >
      <Cell>
        {/* Inputs without an image show their text only. */}
        {imageId && (
          <span className={styles.thumbnail} aria-hidden>
            {thumbnail && <img src={thumbnail} alt="" loading="lazy" />}
          </span>
        )}
        <span className={styles.titleLine}>
          <RowTitleButton title={title} onOpen={onOpen} wraps />
          <LikelySpamMark idea={idea} />
        </span>
      </Cell>
      {columns.map((column) => (
        <IdeaCell
          key={column}
          column={column}
          idea={idea}
          status={status}
          tagLabels={tagLabels}
          autoTagLabels={autoTagLabels}
          leadingVoteCount={leadingVoteCount}
        />
      ))}
    </Row>
  );
};

export default IdeaRow;
