import React, { useMemo, useState } from 'react';

import {
  Box,
  Text,
  Spinner,
  colors,
  fontSizes,
} from '@citizenlab/cl2-component-library';
import styled, { css } from 'styled-components';

import DashboardCard from 'design-system/DashboardCard';
import EmptyState from 'design-system/EmptyState';
import Skeleton from 'design-system/Skeleton';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { transformDemographicsResponse } from 'api/phase_insights/transformDemographics';
import usePhaseInsights from 'api/phase_insights/usePhaseInsights';
import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';
import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import PageBreakBox from 'components/admin/ContentBuilder/Widgets/PageBreakBox';
import {
  tabLineHeight,
  tabPadding,
  tabBorderSize,
  activeBorderSize,
} from 'components/admin/NavigationTabs/tabsStyleConstants';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { usePdfExportContext } from '../pdf/PdfExportContext';
import { useWordSection, type WordSection } from '../word/useWordSection';
import WordExportableInsight from '../word/WordExportableInsight';
import { useWordExportContext } from '../word/WordExportContext';

import DemographicFieldCard from './DemographicFieldCard';
import DemographicFieldContent from './DemographicFieldContent';
import styles from './DemographicsSection.module.css';

// Styled components reusing NavigationTabs constants and styles
const TabsContainer = styled.div`
  display: flex;
  overflow-x: auto;
  min-width: 0;
  border-bottom: ${tabBorderSize}px solid ${colors.divider};
`;

const TabButton = styled.button<{ active: boolean }>`
  ${({ active }) => css`
    flex-shrink: 0;
    white-space: nowrap;
    list-style: none;
    display: flex;
    align-items: center;
    margin-bottom: calc(${tabBorderSize}px * -1);
    border: none;
    background: none;
    border-bottom: ${activeBorderSize}px solid transparent;
    margin-right: 40px;
    cursor: pointer;
    color: ${active ? colors.primary : colors.textSecondary};
    font-size: ${fontSizes.base}px;
    font-weight: 400;
    line-height: ${tabLineHeight}px;
    padding: 0;
    padding-top: ${tabPadding}px;
    padding-bottom: ${tabPadding}px;
    transition: all 100ms ease-out;

    &:first-letter {
      text-transform: uppercase;
    }

    &:hover {
      color: ${colors.primary};
      ${!active && `border-color: ${colors.divider};`}
    }

    ${active &&
    `
      border-color: ${colors.teal500};
      color: ${colors.primary};
    `}
  `}

  @media print {
    display: none;
  }
`;

interface Props {
  phase?: IPhaseData;
}

const DemographicsSection = ({ phase }: Props) => {
  const { formatMessage } = useIntl();
  const { isPdfRenderMode } = usePdfExportContext();
  const redesigned = useProjectBackofficeRedesign() && !isPdfRenderMode;
  const { isDownloadingWord } = useWordExportContext();
  const localize = useLocalize();
  const [selectedFieldIndex, setSelectedFieldIndex] = useState(0);
  const { data: appConfiguration } = useAppConfiguration();

  const privateAttributesInExport =
    appConfiguration?.data.attributes.settings.core
      .private_attributes_in_export !== false;

  const userDataCollection =
    phase?.attributes.user_data_collection || 'anonymous';

  const {
    data: response,
    isLoading,
    error,
  } = usePhaseInsights({
    phaseId: phase?.id || '',
  });

  // A phase whose participants went unmeasured has no audience to describe.
  // Undefined until the metrics land, so the section loads before it decides.
  const showDemographics =
    response?.data.attributes.metrics.participants !== null;

  const blankLabel = formatMessage(messages.noAnswer);
  const demographicsData = useMemo(() => {
    if (userDataCollection === 'anonymous') return null;
    if (!response?.data.attributes.demographics) return null;
    return transformDemographicsResponse(
      response.data.attributes.demographics,
      localize,
      blankLabel
    );
  }, [response, localize, userDataCollection, blankLabel]);

  const fields = useMemo(
    () => demographicsData?.fields || [],
    [demographicsData]
  );

  useWordSection(
    'demographics',
    () => {
      if (fields.length === 0) return [];

      const sections: WordSection[] = [
        {
          type: 'heading',
          text: formatMessage(messages.demographicsAndAudience),
          level: 2,
        },
      ];

      for (const field of fields) {
        if (field.data_points.length === 0) continue;
        sections.push({
          type: 'breakdown',
          title: field.field_name,
          items: field.data_points.map((dp) => ({
            name: dp.label,
            count: dp.count,
            percentage: dp.percentage,
          })),
        });
      }

      return sections;
    },
    { skip: isLoading || !!error || fields.length === 0 }
  );

  // Hidden when private attributes are kept out of exports, and when the phase
  // has no audience to describe
  if (!privateAttributesInExport || !showDemographics) {
    return null;
  }

  if (isLoading && redesigned) {
    return (
      <section aria-busy="true">
        <Skeleton shape="block" height={144} />
      </section>
    );
  }

  if (isLoading) {
    return (
      <WordExportableInsight exportId="demographics">
        <Box
          data-pdf-section="true"
          background="white"
          borderRadius="8px"
          display="flex"
          flexDirection="column"
          gap="24px"
        >
          <Box display="flex" alignItems="center" gap="8px">
            <Text fontSize="m" fontWeight="bold" m="0px">
              {formatMessage(messages.demographicsAndAudience)}
            </Text>
          </Box>
          <Box display="flex" alignItems="center" gap="8px">
            <Spinner size="24px" />
            <Text color="textSecondary" m="0">
              {formatMessage(messages.loadingDemographics)}
            </Text>
          </Box>
        </Box>
      </WordExportableInsight>
    );
  }

  if (error) {
    return (
      <WordExportableInsight exportId="demographics">
        <Box
          data-pdf-section="true"
          background="white"
          borderRadius="8px"
          display="flex"
          flexDirection="column"
          gap="24px"
        >
          <Box display="flex" alignItems="center" gap="8px">
            <Text fontSize="m" fontWeight="bold" m="0px">
              {formatMessage(messages.demographicsAndAudience)}
            </Text>
          </Box>
          <Text color="error">
            {formatMessage(messages.errorLoadingDemographics)}
          </Text>
        </Box>
      </WordExportableInsight>
    );
  }

  // The phase asks no demographic question, as opposed to asking but having
  // no answers yet. An anonymous phase collects no answers at all.
  const asksNoQuestions =
    userDataCollection !== 'anonymous' &&
    !!response?.data.attributes.demographics &&
    fields.length === 0;
  const hasNoAnswers = fields.every((field) =>
    field.data_points.every((point) => point.count === 0)
  );

  if (redesigned && (asksNoQuestions || hasNoAnswers)) {
    return (
      <WordExportableInsight exportId="demographics">
        <DashboardCard
          title={formatMessage(messages.demographicsAndAudienceCard)}
        >
          <EmptyState context="card">
            {formatMessage(
              asksNoQuestions
                ? messages.noDemographicQuestions
                : messages.noDemographicData
            )}
          </EmptyState>
        </DashboardCard>
      </WordExportableInsight>
    );
  }

  if (fields.length === 0) {
    return (
      <WordExportableInsight exportId="demographics">
        <Box
          data-pdf-section="true"
          background="white"
          borderRadius="8px"
          display="flex"
          flexDirection="column"
          gap="24px"
        >
          <Box display="flex" alignItems="center" gap="8px">
            <Text fontSize="m" fontWeight="bold" m="0px">
              {formatMessage(messages.demographicsAndAudience)}
            </Text>
          </Box>
          <Text color="textSecondary">
            {formatMessage(messages.noDemographicData)}
          </Text>
        </Box>
      </WordExportableInsight>
    );
  }

  const renderAllFields = isPdfRenderMode || isDownloadingWord;

  if (renderAllFields) {
    return (
      <WordExportableInsight exportId="demographics">
        <Box
          background="white"
          borderRadius="8px"
          display="flex"
          flexDirection="column"
          gap="24px"
          role="region"
          aria-label={formatMessage(messages.demographicsAndAudience)}
        >
          <PageBreakBox data-pdf-section="true">
            <Box display="flex" flexDirection="column" gap="24px">
              <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
              >
                <Text fontSize="m" fontWeight="bold" m="0px">
                  {formatMessage(messages.demographicsAndAudience)}
                </Text>
              </Box>
              <Box>
                <DemographicFieldContent
                  field={fields[0]}
                  showExportMenu={false}
                />
              </Box>
            </Box>
          </PageBreakBox>

          {fields.slice(1).map((field) => (
            <PageBreakBox key={field.field_id} data-pdf-section="true">
              <Box>
                <DemographicFieldContent field={field} showExportMenu={false} />
              </Box>
            </PageBreakBox>
          ))}
        </Box>
      </WordExportableInsight>
    );
  }

  const tabs = (
    <>
      <TabsContainer
        data-pdf-exclude="true"
        data-cy="e2e-insights-demographic-tabs"
      >
        {fields.map((field, index) => (
          <TabButton
            key={field.field_id}
            active={selectedFieldIndex === index}
            onClick={() => setSelectedFieldIndex(index)}
            type="button"
            aria-selected={selectedFieldIndex === index}
            role="tab"
          >
            {field.field_name}
          </TabButton>
        ))}
      </TabsContainer>

      <Box position="relative" minWidth="0">
        {fields.map((field, index) => {
          const isSelected = index === selectedFieldIndex;
          return (
            <Box
              key={field.field_id}
              position={isSelected ? 'relative' : 'absolute'}
              top={isSelected ? undefined : '0'}
              left={isSelected ? undefined : '0'}
              width="100%"
              opacity={isSelected ? 1 : 0}
              pointerEvents={isSelected ? 'auto' : 'none'}
              aria-hidden={!isSelected}
            >
              <DemographicFieldContent
                field={field}
                showExportMenu={isSelected}
              />
            </Box>
          );
        })}
      </Box>
    </>
  );

  if (redesigned) {
    return (
      <WordExportableInsight exportId="demographics">
        <section
          className={styles.cards}
          aria-label={formatMessage(messages.demographicsAndAudience)}
          data-cy="e2e-insights-demographics"
        >
          {fields.map((field) => (
            <DemographicFieldCard key={field.field_id} field={field} />
          ))}
        </section>
      </WordExportableInsight>
    );
  }

  return (
    <WordExportableInsight exportId="demographics">
      <Box
        background="white"
        borderRadius="8px"
        display="flex"
        flexDirection="column"
        gap="24px"
        role="region"
        aria-label={formatMessage(messages.demographicsAndAudience)}
        position="relative"
      >
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Text fontSize="m" fontWeight="bold" m="0px">
            {formatMessage(messages.demographicsAndAudience)}
          </Text>
        </Box>

        {tabs}
      </Box>
    </WordExportableInsight>
  );
};

export default DemographicsSection;
