import { IFlatCustomField } from 'api/custom_fields/types';

import { Answers, Walk } from 'utils/formLogic/types';
import { walkSurvey } from 'utils/formLogic/walkSurvey';

import { Pages } from '../util';

// The logic refers to questions by id, the form by key.
const answersById = (pages: Pages, formData: Record<string, unknown>) =>
  pages.reduce<Answers>((answers, { pageQuestions }) => {
    pageQuestions.forEach((question) => {
      if (Object.prototype.hasOwnProperty.call(formData, question.key)) {
        answers[question.id] = formData[question.key];
      }
    });
    return answers;
  }, {});

export const walkPages = ({
  pages,
  formData = {},
}: {
  pages: Pages;
  formData?: Record<string, unknown>;
}): Walk =>
  walkSurvey(
    pages.flatMap(({ page, pageQuestions }) => [page, ...pageQuestions]),
    answersById(pages, formData)
  );

export const determineNextPageNumber = ({
  pages,
  currentPageIndex,
  formData,
}: {
  pages: Pages;
  currentPageIndex: number;
  formData?: Record<string, unknown>;
}): number => {
  const { path } = walkPages({ pages, formData });
  const currentPageId =
    currentPageIndex < pages.length ? pages[currentPageIndex].page.id : null;
  const position = currentPageId ? path.indexOf(currentPageId) : -1;
  const nextPageId = position === -1 ? undefined : path[position + 1];
  const nextPageIndex = pages.findIndex(({ page }) => page.id === nextPageId);

  // When the path ends on this page, the survey ends here.
  return nextPageIndex > currentPageIndex ? nextPageIndex : pages.length - 1;
};

// The keys of the questions the respondent does not see with these answers.
export const getHiddenQuestionKeys = ({
  pages,
  formData,
}: {
  pages: Pages;
  formData?: Record<string, unknown>;
}): string[] => {
  const visibleIds = new Set(walkPages({ pages, formData }).visibleIds);

  return pages.flatMap(({ pageQuestions }) =>
    pageQuestions
      .filter((question) => !visibleIds.has(question.id))
      .map((question) => question.key)
  );
};

// How the questions of a page changed after an answer changed: the questions
// that appeared, and those that disappeared with and without an answer. A
// hidden question's answer is cleared, so clearedKeys (the keys of the cleared
// answers) says which were answered.
export const getVisibilityChanges = ({
  questions,
  previousVisibleIds,
  visibleIds,
  clearedKeys,
}: {
  questions: IFlatCustomField[];
  previousVisibleIds: string[];
  visibleIds: string[];
  clearedKeys: string[];
}) => {
  const removed = questions.filter(
    (question) =>
      previousVisibleIds.includes(question.id) &&
      !visibleIds.includes(question.id)
  );
  const answered = removed.filter((question) =>
    clearedKeys.includes(question.key)
  );

  return {
    added: visibleIds.filter((id) => !previousVisibleIds.includes(id)).length,
    removedAnswered: answered.length,
    removedUnanswered: removed.length - answered.length,
  };
};

export const determinePreviousPageNumber = ({
  userNavigationHistory,
  currentPageIndex,
}: {
  userNavigationHistory: number[];
  currentPageIndex: number;
}) => {
  // Rely solely on navigation history
  if (userNavigationHistory.length > 1) {
    // Find the current page in the history
    const currentHistoryIndex =
      userNavigationHistory.lastIndexOf(currentPageIndex);

    // If we found the current page and there's a previous page in history
    if (currentHistoryIndex > 0) {
      return userNavigationHistory[currentHistoryIndex - 1];
    }
  }

  // If no history is available, return the sequential previous page
  return Math.max(0, currentPageIndex - 1);
};
