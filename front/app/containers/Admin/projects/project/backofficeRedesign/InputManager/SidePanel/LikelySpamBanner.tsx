import React from 'react';

import Banner from 'design-system/Banner';

import { IIdeaData } from 'api/ideas/types';

import NotSpamButton from '../NotSpamButton';
import useLikelySpamReasons from '../useLikelySpamReasons';

interface Props {
  idea: IIdeaData;
}

// Says why the open input is likely spam, with a way to mark it as not spam.
const LikelySpamBanner = ({ idea }: Props) => {
  const reasons = useLikelySpamReasons(idea);

  if (!reasons) return null;

  return (
    <Banner tone="warning" action={<NotSpamButton ideaIds={[idea.id]} />}>
      {reasons}
    </Banner>
  );
};

export default LikelySpamBanner;
