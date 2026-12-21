import { PopupEntryPoint } from 'utils/ideaSource';

import { triggerCommunityMonitorModal } from './ModalQueue/modals/CommunityMonitor/events';

/*
// triggerPostActionEvents:
//
// Description: This function is used to trigger any post-action events.
// Example: When a user attends an event, this function can be called to trigger the community monitor modal.
*/
export function triggerPostActionEvents(entryPoint: PopupEntryPoint) {
  setTimeout(() => triggerCommunityMonitorModal(entryPoint), 2000);
}
