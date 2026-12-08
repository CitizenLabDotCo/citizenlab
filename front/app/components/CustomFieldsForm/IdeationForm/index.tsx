import React, { useState } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import useCustomFields from 'api/custom_fields/useCustomFields';
import { IIdeaData } from 'api/ideas/types';
import useAddIdea from 'api/ideas/useAddIdea';
import useUpdateIdea from 'api/ideas/useUpdateIdea';
import useAuthUser from 'api/me/useAuthUser';
import { ParticipationMethod } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';

import useLocale from 'hooks/useLocale';

import { customerAnalyticsEvents, trackEventByName } from 'utils/analytics';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { weglotTranslateIdeaSubmission } from 'utils/weglot';

import { FormValues } from '../Page/types';
import { convertCustomFieldsToNestedPages } from '../util';

import IdeationPage from './IdeationPage';
import { getInitialData } from './utils';

const IdeationForm = ({
  projectId,
  phaseId,
  participationMethod,
  idea,
  initialValues,
  goBack,
}: {
  projectId: string;
  phaseId?: string;
  participationMethod?: ParticipationMethod;
  idea?: IIdeaData;
  // What a manager typed before opening the full form, for a new input.
  initialValues?: FormValues;
  // For the admin idea edit page only
  goBack?: () => void;
}) => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  const { data: appConfiguration } = useAppConfiguration();
  const { data: authUser } = useAuthUser();
  const { data: phase } = usePhase(phaseId);
  const locale = useLocale();

  const { mutateAsync: addIdea } = useAddIdea();
  const { mutateAsync: updateIdea } = useUpdateIdea();
  const { data: customFields } = useCustomFields({
    projectId,
    phaseId,
    publicFields: true,
  });

  if (!phase) return null;

  const nestedPagesData = convertCustomFieldsToNestedPages(customFields || []);

  const showTogglePostAnonymously =
    !!authUser &&
    phase.data.attributes.allow_anonymous_participation &&
    participationMethod !== 'native_survey';

  const lastPageIndex = nestedPagesData.length - 1;

  const onSubmit = async (formValues: FormValues) => {
    if (currentPageIndex === nestedPagesData.length - 2) {
      // Common ground lets admins enter the statement in every platform locale,
      // so the full multiloc hash must be preserved and auto-translation is skipped.
      const isCommonGround = participationMethod === 'common_ground';
      const { translatedTitle, translatedBody, weglotData } = isCommonGround
        ? {
            translatedTitle: undefined,
            translatedBody: undefined,
            weglotData: {},
          }
        : await weglotTranslateIdeaSubmission(
            formValues.title_multiloc?.[locale],
            formValues.body_multiloc?.[locale],
            locale,
            appConfiguration?.data.attributes.settings.core.weglot_api_key
          );
      const translatedFormValues = {
        ...formValues,
        ...(translatedTitle !== undefined && {
          title_multiloc: { [locale]: translatedTitle },
        }),
        ...(translatedBody !== undefined && {
          body_multiloc: { [locale]: translatedBody },
        }),
      };

      if (!idea) {
        const idea = await addIdea({
          phaseId: phase.data.id,
          requestBody: {
            ...translatedFormValues,
            publication_status:
              participationMethod === 'common_ground' ? 'published' : undefined,
            weglot_data: weglotData,
          },
        });
        updateSearchParams({ idea_id: idea.data.id });
        trackEventByName(customerAnalyticsEvents.ideaSubmitted, {
          project_id: projectId,
          phase_id: phase.data.id,
          participation_method: participationMethod,
        });
      } else {
        // Strip away idea_files_attributes from the form values
        // as they are handled via separate API calls
        const { idea_files_attributes: _, ...formValuesWithoutFiles } =
          translatedFormValues;
        const requestBody = {
          ...formValuesWithoutFiles,
          weglot_data: weglotData,
        };
        // Keep location_point_geojson consistent with location_description:
        // null it when the user cleared the description, and also when the
        // form config no longer contains an enabled location field. In that
        // second case the LocationInput never mounts, but defaultValues
        // spread all idea attributes (getInitialData), so the idea's old
        // location_description sits in form state anyway and the idea would
        // invisibly keep a location its form can no longer show or edit.
        const formHasLocationField = customFields?.some(
          (field) => field.key === 'location_description' && field.enabled
        );
        if (!requestBody.location_description || !formHasLocationField) {
          requestBody.location_point_geojson = null;
        }
        await updateIdea({
          id: idea.id,
          requestBody,
        });
        updateSearchParams({ idea_id: idea.id });
      }
      // This is used for the admin idea edit page only
      goBack?.();
    }
    // Go to the next page
    if (currentPageIndex < lastPageIndex) {
      setCurrentPageIndex((pageNumber: number) => pageNumber + 1);
    }
  };
  const initialFormData = {
    ...getInitialData(idea, authUser, phase),
    ...(idea ? {} : initialValues),
  };

  return (
    <Box w="100%">
      {nestedPagesData[currentPageIndex] && (
        <IdeationPage
          page={nestedPagesData[currentPageIndex].page}
          pageQuestions={nestedPagesData[currentPageIndex].pageQuestions}
          currentPageIndex={currentPageIndex}
          lastPageIndex={lastPageIndex}
          setCurrentPageIndex={setCurrentPageIndex}
          showTogglePostAnonymously={showTogglePostAnonymously}
          participationMethod={participationMethod}
          ideaId={idea?.id}
          projectId={projectId}
          onSubmit={onSubmit}
          phase={phase.data}
          defaultValues={initialFormData}
          pages={nestedPagesData}
        />
      )}
    </Box>
  );
};

export default IdeationForm;
