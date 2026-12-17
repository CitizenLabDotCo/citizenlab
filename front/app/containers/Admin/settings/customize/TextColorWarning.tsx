import React from 'react';

import styled from 'styled-components';

import useFeatureFlag from 'hooks/useFeatureFlag';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import Warning from 'components/UI/Warning';

import { FormattedMessage } from 'utils/cl-intl';

import {
  getContrastChecks,
  isFailing,
  TEXT_COLOR_FIELD_ID,
} from './ColorTones/getContrastChecks';
import getEditedPalette from './ColorTones/getEditedPalette';
import Ratio from './ColorTones/Ratio';
import { MIN_CONTRAST } from './ColorTones/types';
import messages from './messages';
import { BrandingColors } from './types';
import WcagLink from './WcagLink';

const FailedChecks = styled.ul`
  margin: 12px 0;
  padding-inline-start: 20px;
`;

interface Props {
  colors: BrandingColors;
  widgetTheme: WidgetTheme;
}

// Repeats the failing rows of the Contrast checks panel next to the field that fixes them.
// Only the text colour needs this: the other rows always pass (getContrastChecks.test.ts).
const TextColorWarning = ({ colors, widgetTheme }: Props) => {
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });

  const widgetPalette = getEditedPalette(colors);
  if (!themedWidgetsEnabled || !widgetPalette) return null;

  const failedChecks = getContrastChecks(widgetPalette, widgetTheme).filter(
    (check) => check.fieldId === TEXT_COLOR_FIELD_ID && isFailing(check)
  );
  if (failedChecks.length === 0) return null;

  return (
    <Warning mt="10px" data-cy="e2e-text-color-warning">
      <>
        <FormattedMessage
          {...messages.textColorTooLight}
          values={{ wcagLink: <WcagLink /> }}
        />
        <FailedChecks>
          {failedChecks.map(({ name, ratio, minimum = MIN_CONTRAST }) => (
            <li key={name.id}>
              <FormattedMessage
                {...messages.textColorFailedCheck}
                values={{
                  check: <FormattedMessage {...name} />,
                  ratio: <Ratio ratio={ratio} />,
                  minimum,
                }}
              />
            </li>
          ))}
        </FailedChecks>
        <FormattedMessage {...messages.textColorChooseDarker} />
      </>
    </Warning>
  );
};

export default TextColorWarning;
