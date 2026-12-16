import { useEffect, useState } from 'react';

import { FieldErrors } from 'react-hook-form';

import { IFlatCustomField } from 'api/custom_fields/types';

import goToQuestion, { QuestionTarget } from './goToQuestion';

// Returns the handler for a submit that fails validation: it takes the
// respondent to the first invalid question of the page. The form should
// render its errors with scrollErrorIntoView off and create the form with
// shouldFocusError off, so that nothing else scrolls the page.
const useGoToFirstError = (questions: IFlatCustomField[]) => {
  // The errors aren't rendered yet when the submit fails, so going to the
  // question waits for the render that shows them.
  const [target, setTarget] = useState<QuestionTarget>();

  useEffect(() => {
    if (target) goToQuestion(target);
  }, [target]);

  return (errors: FieldErrors) => {
    // Select questions also validate the text of their 'Other' option.
    const firstInvalid = questions.find(
      (q) => q.key in errors || `${q.key}_other` in errors
    );
    if (!firstInvalid) return;

    setTarget({
      questionId: firstInvalid.id,
      // When only the 'Other' text is wrong, that box is what needs filling.
      controlName:
        firstInvalid.key in errors ? undefined : `${firstInvalid.key}_other`,
    });
  };
};

export default useGoToFirstError;
