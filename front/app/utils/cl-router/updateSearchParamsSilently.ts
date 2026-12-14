// Sets search params without telling the router, so nothing re-renders. For
// params only read outside React (e.g. by the support widget's URL rules).
// The router patches `window.history.replaceState` to watch the URL; the
// prototype method is the browser's own. The router drops these params on
// its next navigation. Returns whether the URL changed.
export const updateSearchParamsSilently = (
  params: Record<string, string>
): boolean => {
  const url = new URL(window.location.href);

  Object.entries(params).forEach(([name, value]) => {
    url.searchParams.set(name, value);
  });

  if (url.href === window.location.href) return false;

  History.prototype.replaceState.call(
    window.history,
    window.history.state,
    '',
    url.href
  );

  return true;
};
