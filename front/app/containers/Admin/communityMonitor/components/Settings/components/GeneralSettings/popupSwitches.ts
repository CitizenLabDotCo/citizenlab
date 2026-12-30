import { MessageDescriptor } from 'react-intl';

import { SurveyPopupSwitch } from 'api/phases/types';

import messages from './messages';

export const POPUP_SWITCHES: {
  name: SurveyPopupSwitch;
  label: MessageDescriptor;
}[] = [
  {
    name: 'survey_popup_homepage_enabled',
    label: messages.uponLoadingHomepage,
  },
  {
    name: 'survey_popup_custom_page_enabled',
    label: messages.uponLoadingCustomPage,
  },
  {
    name: 'survey_popup_after_event_enabled',
    label: messages.afterEventAttendance,
  },
  { name: 'survey_popup_after_vote_enabled', label: messages.afterVote },
];
