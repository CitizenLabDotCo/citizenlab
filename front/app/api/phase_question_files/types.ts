export interface IPhaseQuestionFile {
  data: {
    id: string;
    type: 'phase_question_file';
    attributes: {
      name: string;
      // In bytes.
      size: number;
      // Read from the file's bytes on upload.
      mime_type: string;
    };
  };
}

export interface AddPhaseQuestionFile {
  phaseId: string;
  // A base64 data URI.
  content: string;
  name: string;
}
