import React, { lazy } from 'react';

import * as yup from 'yup';

import PageLoading from 'components/UI/PageLoading';

import Navigate from 'utils/cl-router/Navigate';
import { createRoute } from 'utils/router';

import { adminRoute } from '../routes';

import { quarters } from './components/LiveMonitor/components/HealthScoreWidget/types';

const LiveMonitor = lazy(() => import('./components/LiveMonitor'));
const Reports = lazy(() => import('./components/Reports'));
// PROTOTYPE
const Share = lazy(() => import('./components/Share'));
const Settings = lazy(() => import('./components/Settings/index'));
const Participants = lazy(() => import('./components/Participants'));

const CommunityMonitorSurveyFormBuilder = lazy(
  () => import('./CommunityMonitorFormBuilder')
);
const AccessRights = lazy(
  () => import('./components/Settings/components/AccessRights')
);
const CommunityMonitorManagement = lazy(
  () => import('./components/Settings/components/CommunityMonitorManagement')
);
const SurveySettings = lazy(
  () => import('./components/Settings/components/SurveySettings')
);
const PopupSettings = lazy(
  () =>
    import(
      './components/Settings/components/SurveySettings/components/PopupSettings'
    )
);

const CommunityMonitor = lazy(() => import('./index'));

// Community monitor layout route
const communityMonitorRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: 'community-monitor',
  component: () => (
    <PageLoading>
      <CommunityMonitor />
    </PageLoading>
  ),
});

const communityMonitorIndexRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: '/',
  component: () => (
    <Navigate to="/admin/community-monitor/live-monitor" replace />
  ),
});

const liveMonitorSearchSchema = yup.object({
  year: yup.string().optional(),
  quarter: yup.string().oneOf(quarters).optional(),
});

const liveMonitorRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: 'live-monitor',
  validateSearch: (search: Record<string, unknown>) =>
    liveMonitorSearchSchema.validateSync(search, { stripUnknown: true }),
  component: () => (
    <PageLoading>
      <LiveMonitor />
    </PageLoading>
  ),
});

const reportsRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: 'reports',
  component: () => (
    <PageLoading>
      <Reports />
    </PageLoading>
  ),
});

// Settings layout route
const settingsRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: 'settings',
  component: () => (
    <PageLoading>
      <Settings />
    </PageLoading>
  ),
});

const settingsIndexRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: '/',
  component: () => (
    <Navigate to="/admin/community-monitor/settings/survey" replace />
  ),
});

const settingsSurveyRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: 'survey',
  component: () => (
    <PageLoading>
      <SurveySettings />
    </PageLoading>
  ),
});

const settingsPopupRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: 'popup',
  component: () => (
    <PageLoading>
      <PopupSettings />
    </PageLoading>
  ),
});

const settingsAccessRightsRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: 'access-rights',
  component: () => (
    <PageLoading>
      <AccessRights />
    </PageLoading>
  ),
});

const settingsModeratorsRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: 'moderators',
  component: () => (
    <PageLoading>
      <CommunityMonitorManagement />
    </PageLoading>
  ),
});

const participantsRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: 'participants',
  component: () => (
    <PageLoading>
      <Participants />
    </PageLoading>
  ),
});

const surveyEditRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: 'projects/$projectId/phases/$phaseId/survey/edit',
  component: () => (
    <PageLoading>
      <CommunityMonitorSurveyFormBuilder />
    </PageLoading>
  ),
});

// PROTOTYPE
const shareRoute = createRoute({
  getParentRoute: () => communityMonitorRoute,
  path: 'share',
  component: () => (
    <PageLoading>
      <Share />
    </PageLoading>
  ),
});

const createAdminCommunityMonitorRoutes = () => {
  return communityMonitorRoute.addChildren([
    communityMonitorIndexRoute,
    liveMonitorRoute,
    reportsRoute,
    shareRoute,
    settingsRoute.addChildren([
      settingsIndexRoute,
      settingsSurveyRoute,
      settingsPopupRoute,
      settingsAccessRightsRoute,
      settingsModeratorsRoute,
    ]),
    participantsRoute,
    surveyEditRoute,
  ]);
};

export default createAdminCommunityMonitorRoutes;
