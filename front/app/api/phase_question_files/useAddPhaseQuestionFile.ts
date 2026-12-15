import { useMutation } from '@tanstack/react-query';
import { CLErrorsWrapper } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import { AddPhaseQuestionFile, IPhaseQuestionFile } from './types';

const addPhaseQuestionFile = ({
  phaseId,
  content,
  name,
}: AddPhaseQuestionFile) =>
  fetcher<IPhaseQuestionFile>({
    path: `/phases/${phaseId}/question_files`,
    action: 'post',
    body: { file: { content, name } },
  });

/** Uploads a file to send with the next question to AI. Only its uploader reads it, through the answer. */
const useAddPhaseQuestionFile = () =>
  useMutation<IPhaseQuestionFile, CLErrorsWrapper, AddPhaseQuestionFile>({
    mutationFn: addPhaseQuestionFile,
  });

export default useAddPhaseQuestionFile;
