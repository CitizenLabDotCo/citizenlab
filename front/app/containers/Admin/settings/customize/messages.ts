/*
 * AdminPage.SettingsPage Messages
 *
 * This contains all the text for the AdminPage.SettingsPage component.
 */

import { defineMessages } from 'react-intl';

export default defineMessages({
  color_primary: {
    id: 'app.containers.AdminPage.SettingsPage.color_primary',
    defaultMessage: 'Primary color',
  },
  color_secondary: {
    id: 'app.containers.AdminPage.SettingsPage.color_secondary',
    defaultMessage: 'Secondary color',
  },
  color_text: {
    id: 'app.containers.AdminPage.SettingsPage.color_text',
    defaultMessage: 'Text color',
  },
  logo: {
    id: 'app.containers.AdminPage.SettingsPage.logo',
    defaultMessage: 'Logo',
  },
  homePageCustomizableSection: {
    id: 'app.components.AdminPage.SettingsPage.homePageCustomizableSection',
    defaultMessage: 'Homepage customizable section',
  },
  eventsSection: {
    id: 'app.components.AdminPage.SettingsPage.eventsSection',
    defaultMessage: 'Events',
  },
  eventsPageSetting: {
    id: 'app.components.AdminPage.SettingsPage.eventsPageSetting',
    defaultMessage: 'Add Events to navigation bar',
  },
  eventsPageSettingDescription: {
    id: 'app.components.AdminPage.SettingsPage.eventsPageSettingDescription',
    defaultMessage:
      'Add a link to view all project events in the navigation bar',
  },
  contrastRatioTooLow: {
    id: 'app.components.AdminPage.SettingsPage.contrastRatioTooLow',
    defaultMessage:
      "The color you selected doesn't have a high enough contrast (to a white background) to comply with the {wcagLink} accessibility standard. {lineBreak} {lineBreak} Not meeting this ratio may impair the user experience of users with visual disabilities, or even make it impossible to use the platform altogether. {lineBreak} {lineBreak} A ratio of at least 4.5 to 1 is needed to comply. Current ratio: {contrastRatio} to 1. Choose a darker color to increase the ratio.",
  },
  projects_header: {
    id: 'app.containers.AdminPage.SettingsPage.projects_header',
    defaultMessage: 'Projects header',
  },
  brandingTitle: {
    id: 'app.containers.AdminPage.SettingsPage.brandingTitle',
    defaultMessage: 'Platform branding',
  },
  brandingDescription: {
    id: 'app.containers.AdminPage.SettingsPage.brandingDescription',
    defaultMessage: 'Add your logo and set the platform colors.',
  },
  brandingDescriptionWithWidgetTheme: {
    id: 'app.containers.AdminPage.SettingsPage.brandingDescriptionWithWidgetTheme',
    defaultMessage:
      'Add your logo, set the platform colors and choose a theme for themed widgets.',
  },
  colorsTitle: {
    id: 'app.containers.AdminPage.SettingsPage.colorsTitle',
    defaultMessage: 'Colors',
  },
  secondaryColorThemedWidgetsHint: {
    id: 'app.containers.AdminPage.SettingsPage.secondaryColorThemedWidgetsHint',
    defaultMessage: 'Themed widgets also use this color, as their accent.',
  },
  widgetThemeTitle: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeTitle',
    defaultMessage: 'Theme',
  },
  widgetThemeDescription: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeDescription',
    defaultMessage:
      'Choose a theme for all the themed widgets on your platform. Existing themed widgets on your pages change with it.',
  },
  widgetThemeCustomFontNote: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeCustomFontNote',
    defaultMessage:
      "Your platform's custom font replaces the theme's own font.",
  },
  widgetThemeEditorial: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeEditorial',
    defaultMessage: 'Editorial',
  },
  widgetThemeEditorialDescription: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeEditorialDescription',
    defaultMessage: 'Serif headings, thin lines and sparing use of color.',
  },
  widgetThemeFriendly: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeFriendly',
    defaultMessage: 'Friendly',
  },
  widgetThemeFriendlyDescription: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeFriendlyDescription',
    defaultMessage: 'Rounded shapes, soft tints and a warm tone.',
  },
  widgetThemeMagazine: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeMagazine',
    defaultMessage: 'Magazine',
  },
  widgetThemeMagazineDescription: {
    id: 'app.containers.AdminPage.SettingsPage.widgetThemeMagazineDescription',
    defaultMessage: 'Bold headings, strong lines and a strong accent.',
  },

  homePageCustomizableDescription: {
    id: 'app.containers.AdminPage.SettingsPage.homePageCustomizableDescription',
    defaultMessage:
      'Add your own content to the customizable section at the bottom of the homepage.',
  },
  projectsHeaderDescription: {
    id: 'app.containers.AdminPage.SettingsPage.projectsHeaderDescription',
    defaultMessage: 'This text is shown on the homepage above the projects.',
  },
});
