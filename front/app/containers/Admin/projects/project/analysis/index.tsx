import React from 'react';

import { Box, colors, stylingConsts } from '@citizenlab/cl2-component-library';
import { createPortal } from 'react-dom';
import { FocusOn } from 'react-focus-on';

import usePhase from 'api/phases/usePhase';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import { useSearch } from 'utils/router';

import InputManagerNotice, {
  INPUT_MANAGER_NOTICE_HEIGHT,
} from './InputManagerNotice';
import InputPreview from './InputPreview';
import InputsList from './InputsList';
import Insights from './Insights';
import SelectedInputContext from './SelectedInputContext';
import Tags from './Tags';
import TopBar from './TopBar';

const Analysis = () => {
  const redesigned = useProjectBackofficeRedesign();
  const { phase_id } = useSearch({
    from: '/$locale/admin/projects/$projectId/analysis/$analysisId',
  });
  const { data: phase } = usePhase(phase_id);

  // The community monitor has no input manager to point to.
  const noticePhase =
    redesigned &&
    phase &&
    phase.data.attributes.participation_method !== 'community_monitor_survey'
      ? phase.data
      : undefined;
  const topOffset =
    stylingConsts.mobileMenuHeight +
    (noticePhase ? INPUT_MANAGER_NOTICE_HEIGHT : 0);
  const columnHeight = `calc(100vh - ${topOffset}px)`;

  const modalPortalElement = document.getElementById('modal-portal');
  if (!modalPortalElement) return null;

  return createPortal(
    <Box
      display="flex"
      flexDirection="column"
      w="100%"
      zIndex="10000"
      position="fixed"
      bgColor={colors.background}
      h="100vh"
    >
      <FocusOn>
        <SelectedInputContext>
          <TopBar />
          <Box pt={`${stylingConsts.mobileMenuHeight}px`}>
            {noticePhase && <InputManagerNotice phase={noticePhase} />}
          </Box>
          <Box display="flex" w="100" alignItems="stretch" gap="8px">
            <Box w="300px" h={columnHeight} mt="12px" bg={colors.white}>
              <Tags />
            </Box>

            <Box flex="1" mt="12px">
              <InputsList />
            </Box>

            <Box
              flex="1"
              overflow="auto"
              h={columnHeight}
              p="12px"
              mt="12px"
              display="flex"
              flexDirection="column"
              bg={colors.white}
            >
              <Box flex="1">
                <InputPreview />
              </Box>
            </Box>

            <Box flex="1" p="12px" mt="12px" h={columnHeight} bg={colors.white}>
              <Insights />
            </Box>
          </Box>
        </SelectedInputContext>
      </FocusOn>
    </Box>,
    modalPortalElement
  );
};

export default Analysis;
