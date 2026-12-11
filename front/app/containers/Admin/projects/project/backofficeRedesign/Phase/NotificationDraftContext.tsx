import { createContext, useContext, useEffect } from 'react';

// Sets whether a notification is switched on in its card, saved or not.
// Undefined drops the notification, so its saved value counts again.
type SetDraft = (campaignId: string, enabled?: boolean) => void;

const NotificationDraftContext = createContext<SetDraft | null>(null);

export const NotificationDraftProvider = NotificationDraftContext.Provider;

// A row tells the card when it is switched, so the card's summary counts the
// switches as they are now. Until then the card counts the saved value. A row
// that goes away is dropped again.
export const useNotificationDraft = (campaignId: string) => {
  const setDraft = useContext(NotificationDraftContext);

  useEffect(
    () => () => setDraft?.(campaignId, undefined),
    [setDraft, campaignId]
  );

  return (enabled: boolean) => setDraft?.(campaignId, enabled);
};
