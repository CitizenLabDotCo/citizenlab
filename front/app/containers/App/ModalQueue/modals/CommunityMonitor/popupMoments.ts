import { IPhaseData, SurveyPopupSwitch } from 'api/phases/types';

import { PopupEntryPoint } from 'utils/ideaSource';

// A new popup entry point does not compile until it names its switch here.
const SWITCH_BY_ENTRY_POINT: Record<
  Exclude<PopupEntryPoint, 'popup_preview'>,
  SurveyPopupSwitch
> = {
  popup_homepage: 'survey_popup_homepage_enabled',
  popup_custom_page: 'survey_popup_custom_page_enabled',
  popup_project_custom_page: 'survey_popup_custom_page_enabled',
  popup_after_event: 'survey_popup_after_event_enabled',
  popup_after_vote: 'survey_popup_after_vote_enabled',
};

export const isPopupSwitchedOn = (
  phase: IPhaseData,
  entryPoint: PopupEntryPoint
) => {
  // An admin can preview the popup whatever is switched off.
  if (entryPoint === 'popup_preview') return true;

  return phase.attributes[SWITCH_BY_ENTRY_POINT[entryPoint]] !== false;
};
