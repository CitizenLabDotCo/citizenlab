import { IFlatCustomField } from 'api/custom_fields/types';

type NumberHash = Record<string, number>;

/* This function is used to calculate the right numbers for each
 * page or question.
 * E.g. if you have a page, a question, a question, and a page,
 * you will get page 1, question 1, question 2, page 2.
 * These page numbers are stored by field id, and used throughout
 * the editor to look up the correct page numbers.
 */
export const getFieldNumbers = (formCustomFields: IFlatCustomField[]) => {
  let pageNumber = 0;
  let questionNumber = 0;

  const pageNumbers: NumberHash = {};
  const sectionNumbers: NumberHash = {};
  const questionNumbers: NumberHash = {};

  formCustomFields.forEach(({ id, input_type, enabled }) => {
    if (!enabled) return;

    if (input_type === 'page') {
      pageNumber++;

      pageNumbers[id] = pageNumber;
    } else {
      questionNumber++;

      questionNumbers[id] = questionNumber;
    }
  });

  return { ...pageNumbers, ...sectionNumbers, ...questionNumbers };
};
