import React, { Dispatch, SetStateAction } from 'react';

import {
  Label,
  ColorPickerInput,
  Text,
  calculateContrastRatio,
  hexToRgb,
} from '@citizenlab/cl2-component-library';
import { get } from 'lodash-es';
import styled from 'styled-components';
import { UploadFile } from 'typings';

import { IUpdatedAppConfigurationProperties } from 'api/app_configuration/types';

import useFeatureFlag from 'hooks/useFeatureFlag';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import {
  Section,
  SectionTitle,
  SectionField,
  SectionDescription,
  SubSectionTitle,
} from 'components/admin/Section';
import ImagesDropzone from 'components/UI/ImagesDropzone';
import Warning from 'components/UI/Warning';

import { FormattedMessage } from 'utils/cl-intl';

import ColorTones from './ColorTones';
import messages from './messages';
import TextColorWarning from './TextColorWarning';
import { BrandingColors } from './types';
import WcagLink from './WcagLink';
import WidgetThemePicker from './WidgetThemePicker';

const ContrastWarning = styled(Warning)`
  margin-top: 10px;
`;

interface Props {
  logo: UploadFile[] | null;
  colors: BrandingColors;
  widgetTheme: WidgetTheme;
  setAttributesDiff: Dispatch<
    SetStateAction<IUpdatedAppConfigurationProperties>
  >;
  setLogo: (logo: UploadFile[] | null) => void;
}

type TenantColor = keyof BrandingColors;

const TENANT_COLORS: TenantColor[] = [
  'color_main',
  'color_secondary',
  'color_text',
];

const contrastRatioWithWhite = (hexColor: string) => {
  const rgbColor = hexToRgb(hexColor);
  if (!rgbColor) return null;

  const { r, g, b } = rgbColor;
  return calculateContrastRatio([255, 255, 255], [r, g, b]);
};

export default ({
  logo,
  colors,
  widgetTheme,
  setAttributesDiff,
  setLogo,
}: Props) => {
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });

  const handleColorPickerOnChange =
    (colorName: TenantColor) => (hexColor: string) => {
      setAttributesDiff((attributesDiff) => {
        return {
          ...attributesDiff,
          settings: {
            ...get(attributesDiff, 'settings', {}),
            core: {
              ...get(attributesDiff, 'settings.core', {}),
              [colorName]: hexColor,
            },
          },
        };
      });
    };

  const handleWidgetThemeChange = (newWidgetTheme: WidgetTheme) => {
    setAttributesDiff((attributesDiff) => ({
      ...attributesDiff,
      settings: {
        ...attributesDiff.settings,
        themed_widgets: {
          ...attributesDiff.settings?.themed_widgets,
          widget_theme: newWidgetTheme,
        },
      },
    }));
  };

  const handleLogoOnAdd = (newImage: UploadFile[]) => {
    setLogo([newImage[0]]);
    setAttributesDiff((attributesDiff) => {
      return {
        ...attributesDiff,
        logo: newImage[0].base64,
        settings: {
          ...get(attributesDiff, 'settings', {}),
          core: {
            ...get(attributesDiff, 'settings.core', {}),
          },
        },
      };
    });
  };

  const handleLogoOnRemove = () => {
    setLogo(null);
    setAttributesDiff((attributesDiff) => {
      return {
        ...attributesDiff,
        logo: null,
        settings: {
          ...get(attributesDiff, 'settings', {}),
          core: {
            ...get(attributesDiff, 'settings.core', {}),
          },
        },
      };
    });
  };

  return (
    <Section key={'branding'}>
      <SectionTitle>
        <FormattedMessage {...messages.brandingTitle} />
      </SectionTitle>
      <SectionDescription>
        <FormattedMessage
          {...(themedWidgetsEnabled
            ? messages.brandingDescriptionWithWidgetTheme
            : messages.brandingDescription)}
        />
      </SectionDescription>

      <SectionField key={'logo'}>
        <SubSectionTitle>
          <FormattedMessage {...messages.logo} />
        </SubSectionTitle>
        <ImagesDropzone
          id="tenant-logo-dropzone"
          acceptedFileTypes={{
            'image/*': ['.jpg', '.jpeg', '.png', '.gif'],
          }}
          images={logo}
          imagePreviewRatio={1}
          maxImagePreviewWidth="150px"
          objectFit="contain"
          onAdd={handleLogoOnAdd}
          onRemove={handleLogoOnRemove}
        />
      </SectionField>

      <SubSectionTitle className="intercom-settings-tab-branding-colors">
        <FormattedMessage {...messages.colorsTitle} />
      </SubSectionTitle>

      {TENANT_COLORS.map((colorName) => {
        const color = colors[colorName];
        const contrastRatio = color ? contrastRatioWithWhite(color) : null;
        const failsOnWhite = contrastRatio !== null && contrastRatio < 4.5;

        return (
          <SectionField key={colorName}>
            <Label htmlFor={`color-input-${colorName}`}>
              <FormattedMessage
                {...{
                  color_main: messages.color_primary,
                  color_secondary: messages.color_secondary,
                  color_text: messages.color_text,
                }[colorName]}
              />
            </Label>
            {color && (
              <ColorPickerInput
                id={`color-input-${colorName}`}
                type="text"
                value={color}
                onChange={handleColorPickerOnChange(colorName)}
              />
            )}
            {colorName === 'color_secondary' && themedWidgetsEnabled && (
              <Text mt="8px" mb="0px" variant="bodyS" color="textSecondary">
                <FormattedMessage
                  {...messages.secondaryColorThemedWidgetsHint}
                />
              </Text>
            )}
            {failsOnWhite && (
              <ContrastWarning>
                <FormattedMessage
                  {...messages.contrastRatioTooLow}
                  values={{
                    wcagLink: <WcagLink />,
                    lineBreak: <br />,
                    contrastRatio: contrastRatio.toFixed(2),
                  }}
                />
              </ContrastWarning>
            )}
            {colorName === 'color_text' && !failsOnWhite && (
              <TextColorWarning colors={colors} widgetTheme={widgetTheme} />
            )}
          </SectionField>
        );
      })}

      <ColorTones colors={colors} widgetTheme={widgetTheme} />

      <WidgetThemePicker
        value={widgetTheme}
        onChange={handleWidgetThemeChange}
      />
    </Section>
  );
};
