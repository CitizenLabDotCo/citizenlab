import React, { Dispatch, SetStateAction, useState } from 'react';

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

import {
  IAppConfigurationSettingsCore,
  IUpdatedAppConfigurationProperties,
} from 'api/app_configuration/types';

import { BrandStyle } from 'hooks/useBrandStyle';
import useFeatureFlag from 'hooks/useFeatureFlag';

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

import BlockStyle from './BlockStyle';
import messages from './messages';

const ContrastWarning = styled(Warning)`
  margin-top: 10px;
`;

// The colours as currently edited: unsaved changes over the saved settings.
export type BrandingColors = Pick<
  IAppConfigurationSettingsCore,
  'color_main' | 'color_secondary' | 'color_text'
>;

interface Props {
  logo: UploadFile[] | null;
  colors: BrandingColors;
  brandStyle: BrandStyle;
  setAttributesDiff: Dispatch<
    SetStateAction<IUpdatedAppConfigurationProperties>
  >;
  setLogo: (logo: UploadFile[] | null) => void;
}

interface ContrastRatios {
  color_main: number | null;
  color_secondary: number | null;
  color_text: number | null;
}

interface ContrastRatioWarnings {
  color_main: boolean;
  color_secondary: boolean;
  color_text: boolean;
}

type TenantColor = keyof ContrastRatios;

const TENANT_COLORS: TenantColor[] = [
  'color_main',
  'color_secondary',
  'color_text',
];

export default ({
  logo,
  colors,
  brandStyle,
  setAttributesDiff,
  setLogo,
}: Props) => {
  const blockLibraryEnabled = useFeatureFlag({ name: 'block_library' });

  const [contrastRatios, setContrastRatios] = useState<ContrastRatios>({
    color_main: null,
    color_secondary: null,
    color_text: null,
  });

  const [contrastRatioWarnings, setContrastRatioWarnings] =
    useState<ContrastRatioWarnings>({
      color_main: false,
      color_secondary: false,
      color_text: false,
    });

  const handleColorPickerOnChange =
    (colorName: TenantColor) => (hexColor: string) => {
      let contrastRatio: number | null = null;
      const rgbColor = hexToRgb(hexColor);

      if (rgbColor) {
        const { r, g, b } = rgbColor;
        contrastRatio = calculateContrastRatio([255, 255, 255], [r, g, b]);
      }

      setContrastRatios((state) => ({
        ...state,
        [colorName]: contrastRatio,
      }));

      setContrastRatioWarnings((state) => ({
        ...state,
        [colorName]: contrastRatio && contrastRatio < 4.5 ? true : false,
      }));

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

  const handleBrandStyleChange = (newBrandStyle: BrandStyle) => {
    setAttributesDiff((attributesDiff) => ({
      ...attributesDiff,
      settings: {
        ...attributesDiff.settings,
        block_library: {
          ...attributesDiff.settings?.block_library,
          brand_style: newBrandStyle,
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
        <FormattedMessage {...messages.brandingDescription} />
      </SectionDescription>

      <SubSectionTitle className="intercom-settings-tab-branding-colors">
        <FormattedMessage {...messages.colorsTitle} />
      </SubSectionTitle>

      {TENANT_COLORS.map((colorName) => {
        const contrastRatioOfColor = contrastRatios[colorName];
        const contrastRatioWarningOfColor = contrastRatioWarnings[colorName];
        const color = colors[colorName];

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
            {colorName === 'color_secondary' && blockLibraryEnabled && (
              <Text mt="8px" mb="0px" variant="bodyS" color="textSecondary">
                <FormattedMessage {...messages.secondaryColorBlockAccentHint} />
              </Text>
            )}
            {contrastRatioWarningOfColor && contrastRatioOfColor && (
              <ContrastWarning>
                <FormattedMessage
                  {...messages.contrastRatioTooLow}
                  values={{
                    wcagLink: (
                      <a
                        href="https://www.w3.org/TR/WCAG22/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        WCAG 2.2 AA
                      </a>
                    ),
                    lineBreak: <br />,
                    contrastRatio: contrastRatioOfColor.toFixed(2),
                  }}
                />
              </ContrastWarning>
            )}
          </SectionField>
        );
      })}

      <BlockStyle
        value={brandStyle}
        colors={colors}
        onChange={handleBrandStyleChange}
      />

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
    </Section>
  );
};
