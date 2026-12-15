import { failedHere } from './failedHere';

const newChat = { chatId: undefined, questionIds: [] };
const chatA = { chatId: 'chat-a', questionIds: ['question-1'] };
const chatB = { chatId: 'chat-b', questionIds: ['question-2'] };

describe('failedHere', () => {
  it('keeps a failed question in the chat it was asked in', () => {
    expect(failedHere({ askedIn: 'chat-a' }, chatA)).toBe(true);
    expect(failedHere({ askedIn: 'chat-a' }, chatB)).toBe(false);
    expect(failedHere({ askedIn: 'chat-a' }, newChat)).toBe(false);
  });

  it('keeps a failed first question in the new chat', () => {
    expect(failedHere({ askedIn: undefined }, newChat)).toBe(true);
    expect(failedHere({ askedIn: undefined }, chatA)).toBe(false);
  });

  it('keeps a failed new answer in the chat of its question', () => {
    expect(failedHere({ questionId: 'question-1' }, chatA)).toBe(true);
    expect(failedHere({ questionId: 'question-1' }, chatB)).toBe(false);
  });
});
