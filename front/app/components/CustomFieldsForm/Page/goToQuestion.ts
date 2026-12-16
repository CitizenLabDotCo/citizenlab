export type QuestionTarget = {
  questionId: string;
  // The name of the control to focus, when it isn't the question's first one.
  controlName?: string;
};

// A rich text editor's toolbar comes before its text area and has controls
// that take focus, so the text area is looked for first.
const RICH_TEXT = '[contenteditable="true"]';
// Hidden and disabled inputs can't take focus. The rating field renders a
// hidden input before its slider, and options past a selection limit are
// disabled.
const FOCUSABLE =
  'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled)';
// Some questions have only a button as their control, like the date picker.
// Elsewhere a button is secondary, like the one that enlarges an image
// option, so it is only used when the question has no other control.
const FALLBACK_FOCUSABLE = 'button:not(:disabled)';

// Takes the respondent to a question: focuses its control and scrolls its
// error into view, or the question itself when it shows no error. The
// question can be taller than the screen, so the error is the better target.
const goToQuestion = ({ questionId, controlName }: QuestionTarget) => {
  const questionEl = document.querySelector(
    `[data-question-id="${questionId}"]`
  );
  if (!questionEl) return;

  const control =
    (controlName &&
      questionEl.querySelector<HTMLElement>(`[name="${controlName}"]`)) ||
    questionEl.querySelector<HTMLElement>(RICH_TEXT) ||
    questionEl.querySelector<HTMLElement>(FOCUSABLE) ||
    questionEl.querySelector<HTMLElement>(FALLBACK_FOCUSABLE);
  control?.focus({ preventScroll: true });

  const errorEl = questionEl.querySelector('[data-testid="error-message"]');
  (errorEl ?? questionEl).scrollIntoView({
    behavior: 'smooth',
    block: 'center',
  });
};

export default goToQuestion;
