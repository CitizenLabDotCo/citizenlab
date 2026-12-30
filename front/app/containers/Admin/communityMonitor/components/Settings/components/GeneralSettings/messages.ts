import { defineMessages } from 'react-intl';

export default defineMessages({
  popup: {
    id: 'app.containers.Admin.communityMonitor.settings.popup',
    defaultMessage: 'Popup',
  },
  previewPopup: {
    id: 'app.containers.Admin.communityMonitor.settings.preview2',
    defaultMessage: 'Preview popup',
  },
  conditionsOn: {
    id: 'app.containers.Admin.communityMonitor.settings.conditionsOn',
    defaultMessage:
      '{count, plural, one {# condition on} other {# conditions on}}',
  },
  defaultFrequency: {
    id: 'app.containers.Admin.communityMonitor.settings.defaultFrequency2',
    defaultMessage: 'The default frequency value is 100%.',
  },
  whatConditionsPopup: {
    id: 'app.containers.Admin.communityMonitor.settings.whatConditionsPopup2',
    defaultMessage: 'Under what conditions can the popup appear for users?',
  },
  uponLoadingHomepage: {
    id: 'app.containers.Admin.communityMonitor.settings.uponLoadingHomepage',
    defaultMessage: 'Upon loading the Homepage',
  },
  uponLoadingCustomPage: {
    id: 'app.containers.Admin.communityMonitor.settings.uponLoadingCustomPage',
    defaultMessage: 'Upon loading a Custom Page',
  },
  afterEventAttendance: {
    id: 'app.containers.Admin.communityMonitor.settings.afterEventAttendance',
    defaultMessage: 'After a user registers an event attendance',
  },
  afterVote: {
    id: 'app.containers.Admin.communityMonitor.settings.afterVote',
    defaultMessage: 'After a user submits a vote',
  },
  popupFrequency: {
    id: 'app.containers.Admin.communityMonitor.settings.frequencyInputLabel3',
    defaultMessage: 'Popup frequency',
  },
  saved: {
    id: 'app.containers.Admin.communityMonitor.settings.saved',
    defaultMessage: 'Saved',
  },
  saveFailed: {
    id: 'app.containers.Admin.communityMonitor.settings.saveFailed',
    defaultMessage: 'The change could not be saved. Please try again.',
  },
});
