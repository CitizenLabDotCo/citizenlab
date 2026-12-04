import { createContext, useContext, useEffect } from 'react';

// Sets whether a notification is switched on in its card, saved or not.
// Undefined drops the notification, so its saved value counts again.
type SetDraft = (campaignId: string, enabled?: boolean) => void;

const NotificationDraftContext = createContext<SetDraft | null>(null);

export const NotificationDraftProvider = NotificationDraftContext.Provider;

// Like useRegisterPageSaver: a row tells the card whether it is switched on,
// so the card's summary counts the switches as they are now.
export const usePublishNotificationDraft = (
  campaignId: string,
  enabled: boolean
) => {
  const setDraft = useContext(NotificationDraftContext);

  useEffect(() => {
    setDraft?.(campaignId, enabled);
    return () => setDraft?.(campaignId, undefined);
  }, [setDraft, campaignId, enabled]);
};
