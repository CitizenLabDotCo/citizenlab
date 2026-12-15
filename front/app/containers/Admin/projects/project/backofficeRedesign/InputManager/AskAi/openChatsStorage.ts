import { initialOpenChats, OpenChats } from './askAiState';

// Per manager and per phase: two managers sharing a browser each keep their
// own tabs, and each phase has its own.
const storageKey = (userId: string, phaseId: string) =>
  `gv-ask-ai-chats:${userId}:${phaseId}`;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** The open chats as the manager left them in this phase, or none. */
export const readOpenChats = (
  userId: string | undefined,
  phaseId: string
): OpenChats => {
  if (!userId) return initialOpenChats;

  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(storageKey(userId, phaseId)) ?? 'null'
    );
    if (typeof stored !== 'object' || stored === null) return initialOpenChats;

    const { visibility, chatId, tabs, seenAt } = stored as Partial<
      Record<keyof OpenChats, unknown>
    >;
    return {
      visibility:
        visibility === 'open' || visibility === 'minimised'
          ? visibility
          : 'closed',
      chatId: typeof chatId === 'string' ? chatId : undefined,
      tabs: isStringArray(tabs) ? tabs : [],
      seenAt:
        typeof seenAt === 'object' && seenAt !== null
          ? Object.fromEntries(
              Object.entries(seenAt).filter(
                (entry): entry is [string, number] =>
                  typeof entry[1] === 'number'
              )
            )
          : {},
    };
  } catch {
    return initialOpenChats;
  }
};

export const writeOpenChats = (
  userId: string | undefined,
  phaseId: string,
  { visibility, chatId, tabs, seenAt }: OpenChats
) => {
  if (!userId) return;

  const kept = Object.fromEntries(
    Object.entries(seenAt).filter(([id]) => tabs.includes(id))
  );
  try {
    window.localStorage.setItem(
      storageKey(userId, phaseId),
      JSON.stringify({ visibility, chatId, tabs, seenAt: kept })
    );
  } catch {
    // Without storage, the tabs last until the page is left.
  }
};

/** Opens a chat in its phase, for when the manager gets there. */
export const openChatIn = (
  userId: string | undefined,
  phaseId: string,
  chatId: string
) => {
  const openChats = readOpenChats(userId, phaseId);
  writeOpenChats(userId, phaseId, {
    ...openChats,
    visibility: 'open',
    chatId,
    tabs: openChats.tabs.includes(chatId)
      ? openChats.tabs
      : [...openChats.tabs, chatId],
  });
};
