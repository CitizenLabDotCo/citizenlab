import React, { useState, useEffect } from 'react';

import { get, isEmpty, omitBy } from 'lodash-es';
import styled from 'styled-components';
import { UploadFile, Multiloc } from 'typings';

import { IUpdatedAppConfigurationProperties } from 'api/app_configuration/types';
import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import useUpdateAppConfiguration from 'api/app_configuration/useUpdateAppConfiguration';

import useLocale from 'hooks/useLocale';
import { toWidgetTheme } from 'hooks/useWidgetTheme';

import { Section, SectionTitle } from 'components/admin/Section';
import StickyContainer from 'components/admin/StickyContainer';
import SubmitWrapper from 'components/admin/SubmitWrapper';

import { convertUrlToUploadFile } from 'utils/fileUtils';
import { isNilOrError } from 'utils/helperUtils';
import { defaultAdminCardPadding } from 'utils/styleConstants';

import sharedSettingsMessages from '../messages';

import Branding from './Branding';
import getSubmitState from './getSubmitState';
import { BrandingColors } from './types';

// StickyContainer's offsets match PageWrapper's padding; the settings card's is smaller.
const SaveBar = styled(StickyContainer)`
  width: calc(100% + ${defaultAdminCardPadding * 2}px);
  margin-left: -${defaultAdminCardPadding}px;
  margin-bottom: -${defaultAdminCardPadding}px;
  padding-left: ${defaultAdminCardPadding}px;
`;

export const StyledSection = styled(Section)`
  margin-bottom 20px;
`;

export const StyledSectionTitle = styled(SectionTitle)`
  margin-bottom 30px;
`;

const SettingsCustomizeTab = () => {
  const [logo, setLogo] = useState<UploadFile[] | null>(null);
  const [attributesDiff, setAttributesDiff] =
    useState<IUpdatedAppConfigurationProperties>({});
  const [titleError, setTitleError] = useState<Multiloc>({});
  const [subtitleError, setSubtitleError] = useState<Multiloc>({});

  const locale = useLocale();
  const { data: appConfiguration } = useAppConfiguration();
  const {
    mutate: updateAppConfiguration,
    isPending,
    error,
    isSuccess,
  } = useUpdateAppConfiguration();

  useEffect(() => {
    const logoUrl = get(appConfiguration, 'data.attributes.logo.large', null);
    if (logoUrl) {
      (async () => {
        const imageFile = await convertUrlToUploadFile(logoUrl);
        if (imageFile) {
          setLogo([imageFile]);
        }
      })();
    }
  }, [appConfiguration]);

  const validate = () => {
    const hasTitleError = !isEmpty(omitBy(titleError, isEmpty));
    const hasSubtitleError = !isEmpty(omitBy(subtitleError, isEmpty));

    setTitleError(titleError);
    setSubtitleError(subtitleError);
    return !hasTitleError && !hasSubtitleError;
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isNilOrError(appConfiguration) && validate()) {
      if (!isEmpty(attributesDiff)) {
        updateAppConfiguration(attributesDiff, {
          onSuccess: () => {
            setAttributesDiff({});
          },
        });
      }
    }
  };

  if (!isNilOrError(locale) && !isNilOrError(appConfiguration)) {
    const savedCore = appConfiguration.data.attributes.settings.core;
    const editedCore = attributesDiff.settings?.core;
    const colors: BrandingColors = {
      color_main: editedCore?.color_main ?? savedCore.color_main,
      color_secondary: editedCore?.color_secondary ?? savedCore.color_secondary,
      color_text: editedCore?.color_text ?? savedCore.color_text,
    };
    const widgetTheme =
      attributesDiff.settings?.themed_widgets?.widget_theme ??
      toWidgetTheme(
        appConfiguration.data.attributes.settings.themed_widgets?.widget_theme
      );

    return (
      <form onSubmit={save}>
        <Branding
          logo={logo}
          colors={colors}
          widgetTheme={widgetTheme}
          setAttributesDiff={setAttributesDiff}
          setLogo={setLogo}
        />

        <SaveBar>
          <SubmitWrapper
            loading={isPending}
            status={getSubmitState({
              errors: error,
              saved: isSuccess,
              attributeDiff: attributesDiff,
            })}
            messages={{
              buttonSave: sharedSettingsMessages.save,
              buttonSuccess: sharedSettingsMessages.saveSuccess,
              messageError: sharedSettingsMessages.saveErrorMessage,
              messageSuccess: sharedSettingsMessages.saveSuccessMessage,
            }}
          />
        </SaveBar>
      </form>
    );
  }

  return null;
};

export default SettingsCustomizeTab;
