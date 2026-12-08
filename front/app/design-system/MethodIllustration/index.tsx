import React from 'react';

import CommonGround from './CommonGround';
import DocumentAnnotation from './DocumentAnnotation';
import Ideation from './Ideation';
import Information from './Information';
import Poll from './Poll';
import Proposals from './Proposals';
import Survey from './Survey';
import Volunteering from './Volunteering';
import Voting from './Voting';
import '../tokens.css';

const ILLUSTRATIONS = {
  ideation: Ideation,
  native_survey: Survey,
  proposals: Proposals,
  document_annotation: DocumentAnnotation,
  poll: Poll,
  voting: Voting,
  common_ground: CommonGround,
  information: Information,
  volunteering: Volunteering,
};

export type IllustratedMethod = keyof typeof ILLUSTRATIONS;

type Props = {
  method: IllustratedMethod;
};

// The resting frame of a method's story, for MethodCard's art slot. It only
// pictures the method, so assistive tech skips it; the card's text says it.
const MethodIllustration = ({ method }: Props) => {
  const Story = ILLUSTRATIONS[method];

  return (
    <div aria-hidden>
      <Story />
    </div>
  );
};

export default MethodIllustration;
