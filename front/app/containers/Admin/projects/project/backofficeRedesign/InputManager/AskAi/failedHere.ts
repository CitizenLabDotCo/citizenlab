interface Chat {
  // Undefined for a new chat, before its first question is saved.
  chatId: string | undefined;
  // The questions in the chat.
  questionIds: string[];
}

/**
 * Whether a failed request belongs to the chat on screen: a question asked in
 * it, or an answer of it made again. A failure stays with its own chat, so it
 * neither shows in nor names another one.
 */
export const failedHere = (
  failed: { askedIn: string | undefined } | { questionId: string },
  { chatId, questionIds }: Chat
) =>
  'askedIn' in failed
    ? failed.askedIn === chatId
    : questionIds.includes(failed.questionId);
