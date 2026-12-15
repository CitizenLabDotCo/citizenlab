import { IPhaseChatData } from 'api/phase_chats/types';

/** A chat's name. A summary moved from AI analysis is named in the user's language. */
const chatTitle = (chat: IPhaseChatData, summaryLabel: string) =>
  chat.attributes.moved_summary ? summaryLabel : chat.attributes.name;

export default chatTitle;
