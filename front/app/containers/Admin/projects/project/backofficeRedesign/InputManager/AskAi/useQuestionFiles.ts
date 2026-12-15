import { useRef, useState } from 'react';

import useAddPhaseQuestionFile from 'api/phase_question_files/useAddPhaseQuestionFile';
import useDeletePhaseQuestionFile from 'api/phase_question_files/useDeletePhaseQuestionFile';

import { getBase64FromFile } from 'utils/fileUtils';

import {
  MAX_FILES,
  pickError,
  QuestionFile,
  uploadError,
} from './questionFiles';

// The files in the Ask AI composer: each uploads as soon as it is picked, so
// it is ready when the question is sent.
const useQuestionFiles = (phaseId: string) => {
  const [files, setFiles] = useState<QuestionFile[]>([]);
  const addFile = useAddPhaseQuestionFile();
  const deleteFile = useDeletePhaseQuestionFile();
  const nextKey = useRef(0);
  // Files removed while they uploaded: their upload is deleted once it lands.
  const removedKeys = useRef(new Set<string>());

  const update = (key: string, file: QuestionFile) =>
    setFiles((current) =>
      current.map((item) => (item.key === key ? file : item))
    );

  const upload = async (key: string, file: File) => {
    const base = { key, name: file.name, size: file.size };
    try {
      const content = await getBase64FromFile(file);
      const uploaded = await addFile.mutateAsync({
        phaseId,
        content,
        name: file.name,
      });
      const { id } = uploaded.data;
      if (removedKeys.current.has(key)) {
        deleteFile.mutate({ phaseId, id });
      } else {
        update(key, { ...base, state: 'ready', id });
      }
    } catch (error) {
      update(key, { ...base, state: 'error', error: uploadError(error) });
    }
  };

  // Files past the fifth are left out, as the + is off from then on.
  const add = (picked: File[]) => {
    const added = picked
      .slice(0, Math.max(MAX_FILES - files.length, 0))
      .map((file): [QuestionFile, File] => {
        nextKey.current += 1;
        const key = String(nextKey.current);
        const error = pickError(file);
        const base = { key, name: file.name, size: file.size };
        return [
          error
            ? { ...base, state: 'error', error }
            : { ...base, state: 'uploading' },
          file,
        ];
      });

    setFiles((current) => [...current, ...added.map(([item]) => item)]);
    added.forEach(([item, file]) => {
      if (item.state === 'uploading') upload(item.key, file);
    });
  };

  const remove = (key: string) => {
    const file = files.find((item) => item.key === key);
    if (file?.state === 'uploading') removedKeys.current.add(key);
    if (file?.state === 'ready') deleteFile.mutate({ phaseId, id: file.id });
    setFiles((current) => current.filter((item) => item.key !== key));
  };

  const readyIds = files.flatMap((file) =>
    file.state === 'ready' ? [file.id] : []
  );

  return {
    files,
    add,
    remove,
    // After sending: the files now belong to the question.
    clear: () => setFiles([]),
    readyIds,
    isUploading: files.some((file) => file.state === 'uploading'),
    isFull: files.length >= MAX_FILES,
  };
};

export default useQuestionFiles;
