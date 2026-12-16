// Mouse drags between pages are unreliable in Cypress, so under Cypress the
// form builder lets e2e tests move a question to the end of another page
// through the same handler as a drop (FormEdit).
export type MoveQuestion = (questionId: string, pageId: string) => void;

declare global {
  interface Window {
    __formBuilderMoveQuestion?: MoveQuestion;
  }
}
