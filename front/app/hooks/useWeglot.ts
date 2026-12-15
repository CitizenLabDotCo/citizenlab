import { useEffect, useState } from 'react';

import {
  WEGLOT_INITIALIZED_EVENT,
  WEGLOT_LANGUAGE_CHANGED_EVENT,
  WEGLOT_READY_EVENT,
  getWeglotCurrentLanguage,
  getWeglotLanguages,
} from 'utils/weglot';

const readWeglot = () => ({
  languages: getWeglotLanguages(),
  currentLang: getWeglotCurrentLanguage(),
});

// The languages the tenant's Weglot project offers and the one the page is
// shown in, kept up to date as Weglot loads and as the visitor switches.
// Both are empty until Weglot has loaded and initialized.
const useWeglot = () => {
  const [weglot, setWeglot] = useState(readWeglot);

  useEffect(() => {
    const sync = () => setWeglot(readWeglot());

    // Weglot may already be on the page (a remount), or still loading from
    // their CDN. Either way we only ever subscribe once it exists.
    const attach = () => {
      // initialize() returns before the project settings have been fetched,
      // so the languages and current language are only readable once Weglot
      // reports itself initialized.
      window.Weglot?.on(WEGLOT_INITIALIZED_EVENT, sync);
      window.Weglot?.on(WEGLOT_LANGUAGE_CHANGED_EVENT, sync);
      sync();
    };

    if (window.Weglot) {
      attach();
    } else {
      window.addEventListener(WEGLOT_READY_EVENT, attach);
    }

    return () => {
      window.removeEventListener(WEGLOT_READY_EVENT, attach);
      window.Weglot?.off(WEGLOT_INITIALIZED_EVENT, sync);
      window.Weglot?.off(WEGLOT_LANGUAGE_CHANGED_EVENT, sync);
    };
  }, []);

  return weglot;
};

export default useWeglot;
