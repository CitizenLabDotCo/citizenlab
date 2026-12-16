// Side-effect import: must run before any date is formatted (overrides the
// native de-AT January month name "Jänner"/"Jän" -> "Januar"/"Jan"). Keep it
// first.
import 'utils/patchIntlDeAtJanuary';
// Side-effect import: inside the admin phase preview, this blocks writes before
// any other module runs. Keep it before the app imports.
import 'utils/phasePreview/install';

import React, { StrictMode, useEffect } from 'react';

import 'assets/css/reset.min.css';
import 'assets/fonts/fonts.css';
import 'tippy.js/dist/tippy.css';
import 'tippy.js/themes/light.css';

import * as Sentry from '@sentry/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { isbot } from 'isbot';
import modules from 'modules';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';

import LanguageProvider from 'containers/LanguageProvider';
import OutletsProvider from 'containers/OutletsProvider';
import 'utils/locale';

import { isGatewayTimeout } from 'utils/cl-react-query/fetcher';
import { queryClient } from 'utils/cl-react-query/queryClient';
import { captureLanding } from 'utils/ideaSource';
import {
  isPhasePreviewFrame,
  phasePreviewReady,
} from 'utils/phasePreview/runtime';
import { announcePaintedToPreviewParent } from 'utils/previewFrame/painted';
import { RouterProvider } from 'utils/router';
import {
  installStaleBuildReload,
  isReloadingForNewBuild,
} from 'utils/staleBuildReload';

import prefetchData from './prefetchData';
import { initRouter, router } from './routes';

// Initialize the router with module routes.
// This must happen before any component renders.
initRouter(modules.routes);

installStaleBuildReload(router);

Sentry.init({
  // Bots cause most of our error volume and we can't act on it.
  enabled: !isPhasePreviewFrame() && !isbot(navigator.userAgent),
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENV,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.tanstackRouterBrowserTracingIntegration(router),
  ],
  tracesSampleRate: 0.05,
  sendClientReports: false,
  denyUrls: [
    // Scripts injected by Meta's in-app browsers (Facebook, Instagram).
    // Sentry matches the frame that threw, so our own errors still get through.
    /^iabjs:\/\//,
  ],
  beforeSend: (event, hint) =>
    isReloadingForNewBuild() || isGatewayTimeout(hint.originalException)
      ? null
      : event,
});

const Root = () => {
  useEffect(() => {
    prefetchData();
    if (!isPhasePreviewFrame()) modules.afterMountApplication();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <OutletsProvider>
        <HelmetProvider>
          <LanguageProvider>
            <RouterProvider router={router} />
          </LanguageProvider>
        </HelmetProvider>
      </OutletsProvider>
      {!isPhasePreviewFrame() && (
        <ReactQueryDevtools
          initialIsOpen={false}
          buttonPosition="bottom-left"
        />
      )}
    </QueryClientProvider>
  );
};

const mountApplication = () => {
  const container = document.getElementById('app');
  const root = createRoot(container!);
  captureLanding();
  try {
    if (!isPhasePreviewFrame()) modules.beforeMountApplication();
  } finally {
    // We don't want to use StrictMode during E2E tests, since it causes test failures due to
    // some issues with the re-rendering & re-running of effects in the JSONForms and react-select libraries.
    window.Cypress
      ? root.render(<Root />)
      : root.render(
          <StrictMode>
            <Root />
          </StrictMode>
        );
    announcePaintedToPreviewParent();
  }
};

// The phase preview mounts once the editor has sent its first snapshot.
const previewReady = phasePreviewReady();
if (previewReady) {
  previewReady.then(mountApplication);
} else {
  mountApplication();
}
