import React from 'react';

import Spinner from 'design-system/Spinner';

import { IFlatCustomField } from 'api/custom_fields/types';
import useIdeaById from 'api/ideas/useIdeaById';

import ResponseAnswers from './ResponseAnswers';

interface Props {
  responseId: string;
  questions: IFlatCustomField[];
}

// A response an answer cites, to read next to the answer.
const CitedResponse = ({ responseId, questions }: Props) => {
  const { data: response } = useIdeaById(responseId);

  if (!response) return <Spinner />;
  return <ResponseAnswers response={response.data} questions={questions} />;
};

export default CitedResponse;
