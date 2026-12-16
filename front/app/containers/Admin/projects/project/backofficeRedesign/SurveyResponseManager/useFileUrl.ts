import useIdeaFiles from 'api/idea_files/useIdeaFiles';

import { FileAnswer } from './answers';

/**
 * Where a response's uploaded file can be opened. Undefined while loading, when
 * not needed, or for files uploaded before files were stored as attachments.
 */
const useFileUrl = (responseId: string | undefined, file: FileAnswer) => {
  const { data: files } = useIdeaFiles(responseId);

  return files?.data.find((uploaded) => uploaded.id === file.id)?.attributes
    .file.url;
};

export default useFileUrl;
