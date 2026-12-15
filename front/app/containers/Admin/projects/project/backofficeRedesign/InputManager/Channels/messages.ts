import { defineMessages } from 'react-intl';

export default defineMessages({
  title3: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.title3',
    defaultMessage: 'Channels',
  },
  summary: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.summary',
    defaultMessage: '{first}{others, plural, =0 {} other { +#}}',
  },
  onlineSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.onlineSetup',
    defaultMessage: 'Always on. Participants post on the platform',
  },
  onlineAlwaysOn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.onlineAlwaysOn',
    defaultMessage: 'Participants can always post on the platform.',
  },
  paperSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.paperSetup',
    defaultMessage: 'Download the form, then import the scans',
  },
  spreadsheetSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.spreadsheetSetup',
    defaultMessage: 'Import a .xlsx file with one entry per row',
  },
  emailSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.emailSetup',
    defaultMessage:
      'Address coming soon. Add emails to To review, and AI proposes contributions from each one',
  },
  whatsappSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.whatsappSetup',
    defaultMessage:
      'Number coming soon. Add messages to To review, and AI matches them to the form',
  },
  audioSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.audioSetup',
    defaultMessage:
      'Recording upload coming soon. Add transcripts to To review',
  },
  smsSetup: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.InputManager.Channels.smsSetup',
    defaultMessage: 'Number coming soon. Add text messages to To review',
  },
});
