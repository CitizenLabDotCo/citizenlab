import eventEmitter from 'utils/eventEmitter';
import { PopupEntryPoint } from 'utils/ideaSource';

const TRIGGER_COMMUNITY_MONITOR_MODAL = 'triggerCommunityMonitorModal';

export function triggerCommunityMonitorModal(entryPoint: PopupEntryPoint) {
  eventEmitter.emit(TRIGGER_COMMUNITY_MONITOR_MODAL, entryPoint);
}

export const triggerCommunityMonitorModal$ =
  eventEmitter.observeEvent<PopupEntryPoint>(TRIGGER_COMMUNITY_MONITOR_MODAL);
