import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import Section from 'components/admin/ContentBuilder/Toolbox/Section';
import ThemedCityAmbitionsElement from 'components/admin/ContentBuilder/Toolbox/ThemedCityAmbitionsElement';
import ThemedClosingSoonElement from 'components/admin/ContentBuilder/Toolbox/ThemedClosingSoonElement';
import ThemedFaqElement from 'components/admin/ContentBuilder/Toolbox/ThemedFaqElement';
import ThemedHowItWorksElement from 'components/admin/ContentBuilder/Toolbox/ThemedHowItWorksElement';
import ThemedImpactStatsElement from 'components/admin/ContentBuilder/Toolbox/ThemedImpactStatsElement';
import ThemedLeaderLetterElement from 'components/admin/ContentBuilder/Toolbox/ThemedLeaderLetterElement';
import ThemedLeaderPortraitElement from 'components/admin/ContentBuilder/Toolbox/ThemedLeaderPortraitElement';
import ThemedStoryOfTheMonthElement from 'components/admin/ContentBuilder/Toolbox/ThemedStoryOfTheMonthElement';
import ThemedWaysToParticipateElement from 'components/admin/ContentBuilder/Toolbox/ThemedWaysToParticipateElement';
import ThemedYouSaidWeDidElement from 'components/admin/ContentBuilder/Toolbox/ThemedYouSaidWeDidElement';
import ThemedDivider from 'components/admin/ContentBuilder/Widgets/ThemedDivider';

import { useIntl } from 'utils/cl-intl';

// Shared by the four public builders' toolboxes. Only adding widgets depends on the feature: a
// stored one still renders when it is off, but live figures are not counted then, so an Impact
// stats widget with one shows nothing.
const ThemedWidgetsSection = () => {
  const { formatMessage } = useIntl();
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });

  if (!themedWidgetsEnabled) return null;

  return (
    <Section>
      <DraggableElement
        id="e2e-draggable-themed-divider"
        component={<ThemedDivider />}
        icon="minus"
        label={formatMessage(ThemedDivider.craft.custom.title)}
      />
      <ThemedImpactStatsElement />
      <ThemedYouSaidWeDidElement />
      <ThemedHowItWorksElement />
      <ThemedFaqElement />
      <ThemedStoryOfTheMonthElement />
      <ThemedWaysToParticipateElement />
      <ThemedCityAmbitionsElement />
      <ThemedLeaderLetterElement />
      <ThemedLeaderPortraitElement />
      <ThemedClosingSoonElement />
    </Section>
  );
};

export default ThemedWidgetsSection;
