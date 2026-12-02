import React, { useState, useEffect } from 'react';

import {
  Box,
  Text,
  colors,
  TooltipContentWrapper,
  Tooltip,
  Dropdown,
  DropdownListItem,
  Badge,
} from '@citizenlab/cl2-component-library';
import { useEditor, SerializedNodes } from '@craftjs/core';
import { SupportedLocale } from 'typings';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import usePhase from 'api/phases/usePhase';
import useProjectById from 'api/projects/useProjectById';
import useUpdateReportLayout from 'api/report_layout/useUpdateReportLayout';
import useRefreshSnapshots from 'api/reporting_queries/useRefreshSnapshots';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';
import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import projectFilesMessages from 'containers/Admin/projects/project/files/components/messages';
import insightWordMessages from 'containers/Admin/projects/project/insights/word/messages';
import { useReportContext } from 'containers/Admin/reporting/context/ReportContext';
import useSaveReport from 'containers/Admin/reporting/hooks/useSaveReport';
import { useReportWordExportContext } from 'containers/Admin/reporting/word/ReportWordExportContext';

import { getResolvedName } from 'components/admin/ContentBuilder/resolvedName';
import Container from 'components/admin/ContentBuilder/TopBar/Container';
import GoBackButton from 'components/admin/ContentBuilder/TopBar/GoBackButton';
import LocaleSelect from 'components/admin/ContentBuilder/TopBar/LocaleSelect';
import SaveButton from 'components/admin/ContentBuilder/TopBar/SaveButton';
import ButtonWithLink from 'components/UI/ButtonWithLink';

import { trackEventByName } from 'utils/analytics';
import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { isCommunityMonitorProject } from 'utils/projectUtils';

import { PLATFORM_TEMPLATE_MIN_NUMBER_OF_NODES_BEFORE_AUTOSAVE } from '../Templates/PlatformTemplate/constants';
import { PROJECT_TEMPLATE_MIN_NUMBER_OF_NODES_BEFORE_AUTOSAVE } from '../Templates/ProjectTemplate/constants';
import { View } from '../ViewContainer/typings';
import ViewPicker from '../ViewContainer/ViewPicker';

import messages from './messages';
import QuitModal from './QuitModal';
import ReportTitle from './ReportTitle';
import tracks from './tracks';

type ContentBuilderTopBarProps = {
  hasPendingState: boolean;
  selectedLocale: SupportedLocale;
  reportId: string;
  layoutId: string;
  isTemplate: boolean;
  saved: boolean;
  view: View;
  setView: (view: View) => void;
  setSaved: (savedNodes: SerializedNodes) => void;
  setSelectedLocale: React.Dispatch<React.SetStateAction<SupportedLocale>>;
};

const TEMPLATE_NODES = new Set([
  'ProjectTemplate',
  'PhaseTemplate',
  'PlatformTemplate',
]);

const isTemplateNode = (resolvedName?: string) => {
  if (!resolvedName) return false;
  return TEMPLATE_NODES.has(resolvedName);
};

const ContentBuilderTopBar = ({
  selectedLocale,
  hasPendingState,
  reportId,
  layoutId,
  isTemplate,
  saved,
  view,
  setView,
  setSaved,
  setSelectedLocale,
}: ContentBuilderTopBarProps) => {
  const { data: appConfig } = useAppConfiguration();
  const [initialized, setInitialized] = useState(false);
  const [showQuitModal, setShowQuitModal] = useState(false);
  const [downloadMenuOpened, setDownloadMenuOpened] = useState(false);
  const [refreshResult, setRefreshResult] = useState<
    { ok: true; count: number } | { ok: false } | null
  >(null);
  const { query } = useEditor();
  // The template seeding below writes one captured set of nodes, so it keeps its
  // own call; everything an admin triggers goes through the shared save.
  const { mutate: updateReportLayout } = useUpdateReportLayout();
  const { save, isPending } = useSaveReport(reportId, setSaved);
  const { mutate: refreshSnapshots, isPending: isRefreshing } =
    useRefreshSnapshots();
  const { projectId, phaseId } = useReportContext();
  const { downloadWord, isDownloading, error, status, progress } =
    useReportWordExportContext();
  const { data: project } = useProjectById(projectId);
  const { data: phase } = usePhase(phaseId);
  const backofficeRedesign = useProjectBackofficeRedesign();

  const localize = useLocalize();
  const { formatMessage } = useIntl();

  const llmReportingEnabled = useFeatureFlag({ name: 'llm_reporting' });
  const disableSave = hasPendingState || saved;
  // Saving before printing is part of the generation flow, so without it unsaved
  // changes still block the export.
  const disablePrint = llmReportingEnabled
    ? hasPendingState
    : hasPendingState || !saved;
  const disableWordExport = isDownloading;
  const hasUnsavedChanges = hasPendingState || !saved;
  const disableDownloadMenu = hasUnsavedChanges && isDownloading;

  const closeModal = () => {
    setShowQuitModal(false);
  };
  const openModal = () => {
    setShowQuitModal(true);
  };
  const goBack = () => {
    if (!saved) {
      openModal();
    } else {
      doGoBack();
    }
  };
  const doGoBack = () => {
    if (projectId && isCommunityMonitorProject(projectId, appConfig)) {
      clHistory.push('/admin/community-monitor/reports');
      return;
    }

    // The redesigned workspace shows the phase preview on its setup page.
    const phaseTab = backofficeRedesign ? 'setup' : 'report';
    const goBackUrl =
      projectId && phaseId
        ? `/admin/projects/${projectId}/phases/${phaseId}/${phaseTab}`
        : '/admin/reporting/report-builder';

    clHistory.push(goBackUrl);
  };

  const handleSave = () => save();

  // The outcome is reported next to the button, the way the Word export reports
  // its progress: a refresh changes every chart at once, so saying nothing would
  // leave an admin guessing whether it happened.
  const handleRefreshData = () => {
    setRefreshResult(null);
    refreshSnapshots(
      { layoutId },
      {
        onSuccess: ({ data }) =>
          setRefreshResult({ ok: true, count: data.attributes.refreshed }),
        onError: () => setRefreshResult({ ok: false }),
      }
    );
  };

  const handleDownloadPdf = () => {
    if (disablePrint) return;

    if (projectId && isCommunityMonitorProject(projectId, appConfig)) {
      trackEventByName(tracks.communinityMonitorReportPrinted);
    }

    const printUrl = `/admin/reporting/report-builder/${reportId}/print`;
    setDownloadMenuOpened(false);

    if (saved || !llmReportingEnabled) {
      window.open(printUrl, '_blank', 'noreferrer');
      return;
    }

    // The print view renders the report the server has, so unsaved edits would
    // print a stale document. Save first, then send the tab there. The tab is
    // opened here, still inside the click, because one opened after the save
    // resolves is a popup and gets blocked.
    const tab = window.open('', '_blank');

    save({
      onSuccess: () => {
        if (tab) tab.location.href = printUrl;
      },
      onError: () => tab?.close(),
    });
  };

  const handleDownloadWord = () => {
    if (disableWordExport) return;
    setDownloadMenuOpened(false);
    downloadWord();
  };

  const toggleDownloadMenu = (value?: boolean) => () => {
    setDownloadMenuOpened(value ?? !downloadMenuOpened);
  };

  const getExportStatusText = () => {
    switch (status) {
      case 'preparing':
        return formatMessage(insightWordMessages.exportPreparing);
      case 'capturing':
        return formatMessage(insightWordMessages.exportCapturing, {
          completed: progress.completed,
          total: progress.total,
        });
      case 'generating':
        return formatMessage(insightWordMessages.exportGenerating);
      default:
        return null;
    }
  };

  useEffect(() => {
    if (!saved) {
      window.onbeforeunload = () => true;
    } else {
      window.onbeforeunload = null;
    }
    return () => {
      window.onbeforeunload = null;
    };
  }, [saved]);

  // This useEffect handles autosave for templates
  useEffect(() => {
    if (initialized) return;

    if (!isTemplate) {
      setInitialized(true);
      return;
    }

    const interval = setInterval(() => {
      const nodes = query.getSerializedNodes();
      // TODO: Fix this the next time the file is edited.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      const firstNode = nodes.ROOT?.nodes[0];
      if (!firstNode) return;

      const resolvedName = getResolvedName(nodes[firstNode]);

      if (!isTemplateNode(resolvedName)) {
        // In theory this should not be possible, but handling
        // it gracefully just in case
        setInitialized(true);
        clearInterval(interval);
        return;
      }

      // Nodes take some time to load. We don't want to save if not
      // all nodes are loaded yet. That's why we add these checks-
      // if we early return here, we basically wait for the next interval and check
      // again if the number of nodes is already correct.
      const numberOfNodes = Object.keys(nodes).length;

      if (
        resolvedName === 'ProjectTemplate' &&
        numberOfNodes < PROJECT_TEMPLATE_MIN_NUMBER_OF_NODES_BEFORE_AUTOSAVE
      ) {
        return;
      }
      if (
        resolvedName === 'PlatformTemplate' &&
        numberOfNodes < PLATFORM_TEMPLATE_MIN_NUMBER_OF_NODES_BEFORE_AUTOSAVE
      ) {
        return;
      }

      updateReportLayout(
        {
          id: reportId,
          craftjs_json: nodes,
          projectId,
        },
        {
          onSuccess: () => {
            setSaved(nodes);
          },
        }
      );

      setInitialized(true);
      clearInterval(interval);
    }, 3000);

    return () => clearInterval(interval);
  }, [
    isTemplate,
    query,
    initialized,
    reportId,
    updateReportLayout,
    projectId,
    setSaved,
  ]);

  return (
    <Container id="e2e-report-builder-topbar" zIndex="100000">
      <QuitModal
        open={showQuitModal}
        onCloseModal={closeModal}
        onGoBack={doGoBack}
      />
      <GoBackButton onClick={goBack} />
      <Box display="flex" p="15px" pl="8px" flexGrow={1} alignItems="center">
        <Box flexGrow={2}>
          <ReportTitle reportId={reportId} />

          {project && phase && (
            <Text m="0" color="textSecondary">
              {localize(project.data.attributes.title_multiloc)}{' '}
              <span style={{ color: colors.black, fontWeight: '700' }}>
                ({localize(phase.data.attributes.title_multiloc)})
              </span>
            </Text>
          )}
        </Box>
        <Box>
          <LocaleSelect locale={selectedLocale} setLocale={setSelectedLocale} />
        </Box>
        {!!phaseId && (
          <Box ml="32px">
            <ViewPicker view={view} setView={setView} />
          </Box>
        )}
        <Box ml="32px">
          <Tooltip
            placement="bottom"
            disabled={!disableDownloadMenu}
            content={
              <TooltipContentWrapper tippytheme="light">
                {formatMessage(messages.cannotPrint)}
              </TooltipContentWrapper>
            }
          >
            <div>
              <ButtonWithLink
                icon="download"
                buttonStyle="secondary-outlined"
                iconColor={colors.textPrimary}
                iconSize="16px"
                px="12px"
                py="8px"
                onClick={toggleDownloadMenu()}
                disabled={disableDownloadMenu}
                processing={isDownloading}
              >
                {formatMessage(messages.download)}
              </ButtonWithLink>
            </div>
          </Tooltip>
          <Dropdown
            width="max-content"
            top="35px"
            right="12px"
            zIndex="1000002"
            opened={downloadMenuOpened}
            onClickOutside={toggleDownloadMenu(false)}
            content={
              <Box style={{ whiteSpace: 'nowrap' }}>
                <DropdownListItem
                  onClick={handleDownloadPdf}
                  disabled={disablePrint}
                >
                  {formatMessage(messages.downloadAsPdf)}
                </DropdownListItem>
                <DropdownListItem
                  onClick={handleDownloadWord}
                  disabled={disableWordExport}
                >
                  <Box display="inline-flex" alignItems="center" gap="6px">
                    {formatMessage(messages.downloadAsWord)}
                    <Badge color={colors.coolGrey600} className="inverse">
                      {formatMessage(projectFilesMessages.beta)}
                    </Badge>
                  </Box>
                </DropdownListItem>
              </Box>
            }
          />
        </Box>
        {/* Only reports that can hold chart blocks have stored answers to
            refresh. Which of those blocks actually needs re-running is the
            server's call: it re-runs the queries the report has stored. */}
        {llmReportingEnabled && (
          <Box ml="16px" display="flex" alignItems="center" gap="8px">
            <Tooltip
              placement="bottom"
              content={
                <TooltipContentWrapper tippytheme="light">
                  {formatMessage(messages.refreshDataTooltip)}
                </TooltipContentWrapper>
              }
            >
              <div>
                <ButtonWithLink
                  id="e2e-refresh-report-data"
                  icon="refresh"
                  buttonStyle="secondary-outlined"
                  iconColor={colors.textPrimary}
                  iconSize="16px"
                  px="12px"
                  py="8px"
                  onClick={handleRefreshData}
                  disabled={isRefreshing}
                  processing={isRefreshing}
                >
                  {formatMessage(messages.refreshData)}
                </ButtonWithLink>
              </div>
            </Tooltip>
            {refreshResult && !isRefreshing && (
              <Text
                m="0"
                fontSize="s"
                color={refreshResult.ok ? 'textSecondary' : 'error'}
              >
                {refreshResult.ok
                  ? formatMessage(messages.refreshDataSuccess, {
                      count: refreshResult.count,
                    })
                  : formatMessage(messages.refreshDataError)}
              </Text>
            )}
          </Box>
        )}
        {isDownloading && getExportStatusText() && (
          <Box ml="16px">
            <Text m="0" color="textSecondary" fontSize="s">
              {getExportStatusText()}
            </Text>
          </Box>
        )}
        {error && !isDownloading && (
          <Box ml="16px">
            <Text m="0" color="error" fontSize="s">
              {error}
            </Text>
          </Box>
        )}
        <SaveButton
          isDisabled={disableSave}
          isLoading={isPending}
          isSaved={saved}
          onSave={handleSave}
        />
      </Box>
    </Container>
  );
};

export default ContentBuilderTopBar;
