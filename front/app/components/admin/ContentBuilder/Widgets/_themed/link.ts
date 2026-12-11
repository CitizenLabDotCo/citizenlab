import { removeLocale } from 'utils/cl-router/updateLocationDescriptor';

// Anchored, unlike isValidUrl: only a web or mail address passes, never `javascript:`.
const SAFE_URL = /^(https?:\/\/\S+|mailto:\S+)$/i;

export const isSafeUrl = (url: string) => SAFE_URL.test(url.trim());

// A link as drawn: a path on this platform, opened by the router, or an address elsewhere.
export type LinkTarget =
  | { internal: true; path: string }
  | { internal: false; url: string };

// Checked again here, as links written through MCP never pass the settings' check. An unsafe
// or unreadable address gives no link, so its part is not drawn.
export const toLinkTarget = (
  url: string | undefined,
  host: string
): LinkTarget | null => {
  const trimmed = url?.trim();
  if (!trimmed || !isSafeUrl(trimmed)) return null;
  if (trimmed.toLowerCase().startsWith('mailto:')) {
    return { internal: false, url: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.host !== host) return { internal: false, url: parsed.href };

  // The router adds the visitor's own locale back.
  const { pathname } = removeLocale(parsed.pathname);
  return {
    internal: true,
    path: `${pathname ?? '/'}${parsed.search}${parsed.hash}`,
  };
};
