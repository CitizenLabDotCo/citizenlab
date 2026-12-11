import React from 'react';

import { IIdeaData } from 'api/ideas/types';

import UserName from 'components/UI/UserName';
import userNameMessages from 'components/UI/UserName/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './SidePanel.module.css';

interface Props {
  idea: IIdeaData;
}

// An idea whose author deleted their account shows as anonymous, like an
// idea posted anonymously.
const AuthorName = ({ idea }: Props) => {
  const { formatMessage } = useIntl();
  const authorId = idea.relationships.author?.data?.id;

  if (!authorId && !idea.attributes.anonymous) {
    return (
      <span className={styles.author}>
        {formatMessage(userNameMessages.anonymous)}
      </span>
    );
  }

  return (
    // UserName draws its own text, so it gets the size and colour of the line.
    <UserName
      userId={authorId ?? null}
      anonymous={idea.attributes.anonymous}
      fontSize={12}
      fontWeight={500}
      color="var(--gv-text-primary)"
    />
  );
};

export default AuthorName;
