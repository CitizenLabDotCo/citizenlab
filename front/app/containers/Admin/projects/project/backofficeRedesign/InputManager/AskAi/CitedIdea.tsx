import React from 'react';

import Spinner from 'design-system/Spinner';

import useIdeaById from 'api/ideas/useIdeaById';

import useLocalize from 'hooks/useLocalize';

import IdeaContent from '../SidePanel/IdeaContent';

import styles from './AskAi.module.css';

interface Props {
  ideaId: string;
}

// An idea an answer cites, to read next to the answer.
const CitedIdea = ({ ideaId }: Props) => {
  const localize = useLocalize();
  const { data: idea } = useIdeaById(ideaId);

  if (!idea) return <Spinner />;

  return (
    <div className={styles.citedInput}>
      <h3 className={styles.citedInputTitle}>
        {localize(idea.data.attributes.title_multiloc)}
      </h3>
      <IdeaContent idea={idea.data} />
    </div>
  );
};

export default CitedIdea;
