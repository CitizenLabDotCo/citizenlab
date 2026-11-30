import { Answers, Program, Walk } from 'utils/formLogic/types';
import { walkSurvey } from 'utils/formLogic/walkSurvey';

import { Pages } from '../util';

// Without a program the survey has no logic: every page leads to the next one.
const sequentialProgram = (pages: Pages): Program => ({
  pages: pages.map(({ page, pageQuestions }) => ({
    id: page.id,
    fields: pageQuestions.map((question) => question.id),
  })),
});

// The program refers to questions by id, the form by key.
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
  program,
  formData = {},
}: {
  pages: Pages;
  program?: Program;
  formData?: Record<string, unknown>;
}): Walk =>
  walkSurvey(program ?? sequentialProgram(pages), answersById(pages, formData));

export const determineNextPageNumber = ({
  pages,
  program,
  currentPageIndex,
  formData,
}: {
  pages: Pages;
  program?: Program;
  currentPageIndex: number;
  formData?: Record<string, unknown>;
}): number => {
  const { path } = walkPages({ pages, program, formData });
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
  program,
  formData,
}: {
  pages: Pages;
  program?: Program;
  formData?: Record<string, unknown>;
}): string[] => {
  const visibleIds = new Set(
    walkPages({ pages, program, formData }).visibleIds
  );

  return pages.flatMap(({ pageQuestions }) =>
    pageQuestions
      .filter((question) => !visibleIds.has(question.id))
      .map((question) => question.key)
  );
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
