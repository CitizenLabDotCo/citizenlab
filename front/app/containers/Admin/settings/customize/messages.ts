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
  brandingDescriptionWithBlockStyle: {
    id: 'app.containers.AdminPage.SettingsPage.brandingDescriptionWithBlockStyle',
    defaultMessage:
      'Add your logo, set the platform colors and choose a style for Library blocks.',
  },
  colorsTitle: {
    id: 'app.containers.AdminPage.SettingsPage.colorsTitle',
    defaultMessage: 'Colors',
  },
  secondaryColorBlockAccentHint: {
    id: 'app.containers.AdminPage.SettingsPage.secondaryColorBlockAccentHint',
    defaultMessage: 'Library blocks also use this color, as their accent.',
  },
  blockStyleTitle: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleTitle',
    defaultMessage: 'Block style',
  },
  blockStyleDescription: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleDescription',
    defaultMessage:
      'Choose one style for all Library blocks on your platform. Blocks already on your pages change with it.',
  },
  blockStyleCustomFontNote: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleCustomFontNote',
    defaultMessage:
      "Your platform's custom font replaces the style's own font.",
  },
  blockStyleEditorial: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleEditorial',
    defaultMessage: 'Editorial',
  },
  blockStyleEditorialDescription: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleEditorialDescription',
    defaultMessage: 'Serif headings, thin lines and sparing use of color.',
  },
  blockStyleFriendly: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleFriendly',
    defaultMessage: 'Friendly',
  },
  blockStyleFriendlyDescription: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleFriendlyDescription',
    defaultMessage: 'Rounded shapes, soft tints and a warm tone.',
  },
  blockStyleMagazine: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleMagazine',
    defaultMessage: 'Magazine',
  },
  blockStyleMagazineDescription: {
    id: 'app.containers.AdminPage.SettingsPage.blockStyleMagazineDescription',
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
