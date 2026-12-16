import { IFlatCustomField } from 'api/custom_fields/types';

import { convertCustomFieldsToNestedPages } from 'components/CustomFieldsForm/util';

// A click on an answer opens the survey with that answer selected, so the widget
// can only show a question that is on the first page and always visible.
// The back end applies the same rule and has the last word
// (CommunityMonitorService#widget_questions). Once widgets cover surveys in
// general, the back end should send this list instead.
export const getWidgetQuestions = (customFields: IFlatCustomField[]) =>
  convertCustomFieldsToNestedPages(customFields)
    .slice(0, 1)
    .flatMap((firstPage) => firstPage.pageQuestions)
    .filter(
      (question) =>
        question.input_type === 'sentiment_linear_scale' &&
        !question.logic.display
    );
