import React, { useId } from 'react';

import {
  Toggle,
  IconTooltip,
  Box,
  Text,
} from '@citizenlab/cl2-component-library';
import { useRouter } from '@tanstack/react-router';
import { CLErrors } from 'typings';

import { FieldError } from 'design-system/Field';
import Link from 'design-system/Link';

import { InputTerm, PresentationMode } from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import PanelGroup from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelGroup';
import inputTagsMessages from 'containers/Admin/projects/project/backofficeRedesign/InputTags/messages';

import useApiErrorText from 'components/admin/MultilocFields/useApiErrorText';
import { SectionField, SubSectionTitle } from 'components/admin/Section';
import viewNameMessages from 'components/PostCardsComponents/messages';
import Error from 'components/UI/Error';

import { FormattedMessage, MessageDescriptor, useIntl } from 'utils/cl-intl';
import { useParams } from 'utils/router';

import messages from '../../../../../messages';

import MapConfigButton from './MapConfigButton';
import ViewRow from './ViewRow';
import styles from './ViewSelector.module.css';
import 'design-system/tokens.css';

interface ViewOption {
  value: PresentationMode;
  title: MessageDescriptor;
  shortTitle: MessageDescriptor;
  description: MessageDescriptor;
  descriptionValues?: Record<string, React.ReactNode>;
  alwaysEnabled?: boolean;
}

interface Props {
  presentation_mode: PresentationMode | null | undefined;
  available_views: PresentationMode[] | null | undefined;
  apiErrors: CLErrors | null | undefined;
  handleIdeasDisplayChange: (presentation_mode: PresentationMode) => void;
  handleAvailableViewsChange: (
    available_views: PresentationMode[],
    presentation_mode?: PresentationMode
  ) => void;
  title?: MessageDescriptor;
  hideFeed?: boolean;
  inputTerm?: InputTerm | null;
  variant?: 'default' | 'panel';
}

const ViewSelector = ({
  presentation_mode,
  available_views,
  apiErrors,
  handleIdeasDisplayChange,
  handleAvailableViewsChange,
  title,
  hideFeed,
  inputTerm,
  variant = 'default',
}: Props) => {
  const { formatMessage } = useIntl();
  const errorId = useId();
  const getApiErrorMessage = useApiErrorText();
  const { projectId, phaseId } = useParams({ strict: false }) as {
    projectId: string;
    phaseId: string;
  };
  const ideaFeedEnabled = useFeatureFlag({ name: 'idea_feed' });
  const router = useRouter();

  const panel = variant === 'panel';
  const term = inputTerm ?? 'idea';

  const currentAvailableViews = available_views || ['card'];

  const inputFormUrl = `/admin/projects/${projectId}/phases/${phaseId}/form/edit`;
  const inputFormLink = (
    <a href={inputFormUrl} target="_blank" rel="noreferrer">
      {panel
        ? formatMessage(messages.methodFormLink, { inputTerm: term })
        : formatMessage(messages.locationFieldWarningLink)}
    </a>
  );

  // In the workspace the tags page opens in place, like the setup card does.
  const workspaceTagsUrl = router.buildLocation({
    to: '.',
    search: (search) => ({ ...search, input_tags: true }),
  }).href;
  const inputTagsLink = panel ? (
    <Link href={workspaceTagsUrl}>
      {formatMessage(inputTagsMessages.tagsTitle, { inputTerm: term })}
    </Link>
  ) : (
    <a
      href={`/admin/projects/${projectId}/general/input-tags`}
      target="_blank"
      rel="noreferrer"
    >
      {formatMessage(messages.inputTagsPageLink)}
    </a>
  );

  const viewOptions: ViewOption[] = [
    {
      value: 'card',
      title: messages.listViewTitle,
      shortTitle: viewNameMessages.list,
      description: panel
        ? messages.methodListViewDescription
        : messages.listViewDescription,
      descriptionValues: panel ? { inputTerm: term } : undefined,
      alwaysEnabled: true,
    },
    {
      value: 'map',
      title: messages.mapViewTitle,
      shortTitle: viewNameMessages.map,
      description: panel
        ? messages.methodMapViewDescription
        : messages.mapViewDescription,
      descriptionValues: panel
        ? { inputFormLink, inputTerm: term }
        : { inputFormLink },
    },
    // Feed view is hidden for voting and proposals phases, as it's only relevant for ideation
    ...(ideaFeedEnabled && !hideFeed
      ? [
          {
            value: 'feed' as const,
            title: messages.feedViewTitle,
            shortTitle: viewNameMessages.perspectives,
            description: messages.feedViewDescription,
            descriptionValues: { inputTagsLink },
          },
        ]
      : []),
  ];

  const handleToggle = (view: PresentationMode) => () => {
    const isEnabled = currentAvailableViews.includes(view);

    if (isEnabled) {
      const newViews = currentAvailableViews.filter((v) => v !== view);
      if (view === presentation_mode) {
        handleAvailableViewsChange(newViews, 'card');
      } else {
        handleAvailableViewsChange(newViews);
      }
    } else {
      handleAvailableViewsChange([...currentAvailableViews, view]);
    }
  };

  const handleMakeDefault = (view: PresentationMode) => () => {
    handleIdeasDisplayChange(view);
  };

  if (variant === 'panel') {
    const defaultView = viewOptions.find(
      (option) => option.value === presentation_mode
    );
    const otherViewsCount = viewOptions.filter(
      (option) =>
        option.value !== presentation_mode &&
        currentAvailableViews.includes(option.value)
    ).length;
    const defaultViewName =
      defaultView && formatMessage(defaultView.shortTitle);
    const errorMessage = getApiErrorMessage(apiErrors?.presentation_mode);

    return (
      <PanelGroup
        reviewKey="views"
        label={formatMessage(title || messages.availableViews)}
        summary={
          defaultViewName && otherViewsCount > 0
            ? formatMessage(messages.availableViewsSummary, {
                defaultView: defaultViewName,
                otherViewsCount,
              })
            : defaultViewName
        }
      >
        <div
          className={styles.views}
          role="group"
          aria-label={formatMessage(title || messages.availableViews)}
          aria-describedby={errorMessage ? errorId : undefined}
        >
          {viewOptions.map((option) => (
            <div key={option.value} className={styles.view}>
              <ViewRow
                title={formatMessage(option.title)}
                description={
                  <FormattedMessage
                    {...option.description}
                    values={option.descriptionValues}
                  />
                }
                enabled={currentAvailableViews.includes(option.value)}
                alwaysEnabled={option.alwaysEnabled}
                isDefault={presentation_mode === option.value}
                onToggle={handleToggle(option.value)}
                onMakeDefault={handleMakeDefault(option.value)}
              >
                {option.value === 'map' && (
                  <MapConfigButton projectId={projectId} />
                )}
              </ViewRow>
            </div>
          ))}
        </div>
        {errorMessage && <FieldError id={errorId}>{errorMessage}</FieldError>}
      </PanelGroup>
    );
  }

  return (
    <SectionField>
      <SubSectionTitle>
        <FormattedMessage {...(title || messages.availableViews)} />
      </SubSectionTitle>
      {viewOptions.map((option) => {
        const isEnabled = currentAvailableViews.includes(option.value);
        const isDefault = presentation_mode === option.value;

        return (
          <Box key={option.value} mb="16px">
            <Box display="flex" alignItems="flex-start" gap="12px">
              <Toggle
                checked={isEnabled}
                disabled={option.alwaysEnabled}
                onChange={handleToggle(option.value)}
              />
              <Box>
                <Box display="flex" alignItems="center" gap="4px">
                  <Text fontWeight="bold" fontSize="base" mb="0px" as="span">
                    {formatMessage(option.title)}
                  </Text>
                  {option.alwaysEnabled && (
                    <IconTooltip
                      content={formatMessage(messages.listViewCannotBeDisabled)}
                    />
                  )}
                </Box>
                <Text
                  color="textSecondary"
                  fontSize="s"
                  mb="4px"
                  as="span"
                  display="block"
                >
                  <FormattedMessage
                    {...option.description}
                    values={option.descriptionValues}
                  />
                </Text>
                {isEnabled && isDefault && (
                  <Text
                    color="primary"
                    fontSize="s"
                    fontWeight="bold"
                    mb="0px"
                    as="span"
                  >
                    {formatMessage(messages.defaultLabel)}
                  </Text>
                )}
                {isEnabled && !isDefault && (
                  <Text
                    color="teal400"
                    fontSize="s"
                    mb="0px"
                    as="span"
                    display="block"
                    textDecoration="underline"
                    style={{ cursor: 'pointer' }}
                    onClick={handleMakeDefault(option.value)}
                  >
                    {formatMessage(messages.makeDefault)}
                  </Text>
                )}
              </Box>
            </Box>
          </Box>
        );
      })}
      <Error apiErrors={apiErrors && apiErrors.presentation_mode} />
    </SectionField>
  );
};

export default ViewSelector;
