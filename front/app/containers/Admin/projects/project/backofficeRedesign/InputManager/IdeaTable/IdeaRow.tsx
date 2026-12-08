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
  idea: IIdeaData;
  columns: ColumnKey[];
  statuses: IIdeaStatusData[];
  tagLabels: Map<string, string>;
  active: boolean;
  showVoteThumbnail: boolean;
  leadingVoteCount?: number;
  onOpen: () => void;
}

const IdeaRow = ({
  idea,
  columns,
  statuses,
  tagLabels,
  active,
  showVoteThumbnail,
  leadingVoteCount,
  onOpen,
}: Props) => {
  const localize = useLocalize();
  const { attributes, relationships } = idea;
  const status = statuses.find(
    (status) => status.id === relationships.idea_status.data?.id
  );
  const title = localize(attributes.title_multiloc);
  const imageId = showVoteThumbnail
    ? relationships.idea_images.data?.[0]?.id
    : undefined;
  const { data: image } = useIdeaImage(idea.id, imageId);
  const thumbnail = image?.data.attributes.versions.small;

  return (
    <Row
      id={idea.id}
      textValue={title}
      isActive={active}
      onAction={onOpen}
      data-cy={`e2e-idea-row-${idea.id}`}
    >
      <Cell>
        {/* Options without an image are shown as text only. */}
        {imageId && (
          <span className={styles.thumbnail} aria-hidden>
            {thumbnail && <img src={thumbnail} alt="" loading="lazy" />}
          </span>
        )}
        <RowTitleButton title={title} onOpen={onOpen} />
        <LikelySpamMark idea={idea} />
      </Cell>
      {columns.map((column) => (
        <IdeaCell
          key={column}
          column={column}
          idea={idea}
          status={status}
          tagLabels={tagLabels}
          leadingVoteCount={leadingVoteCount}
        />
      ))}
    </Row>
  );
};

export default IdeaRow;
