import { mockPhaseInformationData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData, SurveyPopupSwitch } from 'api/phases/types';

import { PopupEntryPoint } from 'utils/ideaSource';

import { isPopupSwitchedOn } from './popupMoments';

const phaseWithOff = (...switchedOff: SurveyPopupSwitch[]): IPhaseData => ({
  ...mockPhaseInformationData,
  attributes: {
    ...mockPhaseInformationData.attributes,
    survey_popup_homepage_enabled: true,
    survey_popup_custom_page_enabled: true,
    survey_popup_after_event_enabled: true,
    survey_popup_after_vote_enabled: true,
    ...Object.fromEntries(switchedOff.map((name) => [name, false])),
  },
});

const ENTRY_POINTS: PopupEntryPoint[] = [
  'popup_homepage',
  'popup_custom_page',
  'popup_project_custom_page',
  'popup_after_event',
  'popup_after_vote',
  'popup_preview',
];

const switchedOnFor = (phase: IPhaseData) =>
  ENTRY_POINTS.filter((entryPoint) => isPopupSwitchedOn(phase, entryPoint));

describe('isPopupSwitchedOn', () => {
  it('is on at every moment when nothing is switched off', () => {
    expect(switchedOnFor(phaseWithOff())).toEqual(ENTRY_POINTS);
  });

  it('is off on the homepage only when the homepage is switched off', () => {
    expect(
      switchedOnFor(phaseWithOff('survey_popup_homepage_enabled'))
    ).toEqual([
      'popup_custom_page',
      'popup_project_custom_page',
      'popup_after_event',
      'popup_after_vote',
      'popup_preview',
    ]);
  });

  it('is off on both kinds of custom page when custom pages are switched off', () => {
    expect(
      switchedOnFor(phaseWithOff('survey_popup_custom_page_enabled'))
    ).toEqual([
      'popup_homepage',
      'popup_after_event',
      'popup_after_vote',
      'popup_preview',
    ]);
  });

  it('is off after an event registration only when that is switched off', () => {
    expect(
      switchedOnFor(phaseWithOff('survey_popup_after_event_enabled'))
    ).toEqual([
      'popup_homepage',
      'popup_custom_page',
      'popup_project_custom_page',
      'popup_after_vote',
      'popup_preview',
    ]);
  });

  it('is off after a vote only when that is switched off', () => {
    expect(
      switchedOnFor(phaseWithOff('survey_popup_after_vote_enabled'))
    ).toEqual([
      'popup_homepage',
      'popup_custom_page',
      'popup_project_custom_page',
      'popup_after_event',
      'popup_preview',
    ]);
  });

  it('still allows the preview when every moment is switched off', () => {
    expect(
      switchedOnFor(
        phaseWithOff(
          'survey_popup_homepage_enabled',
          'survey_popup_custom_page_enabled',
          'survey_popup_after_event_enabled',
          'survey_popup_after_vote_enabled'
        )
      )
    ).toEqual(['popup_preview']);
  });
});
