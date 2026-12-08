import { defineMessages } from 'react-intl';

export default defineMessages({
  participationDeviceTitle: {
    id: 'app.containers.Admin.projects.project.participationDeviceTitle',
    defaultMessage: 'Participant device',
  },
  participationDeviceDescription: {
    id: 'app.containers.Admin.projects.project.participationDeviceDescription',
    defaultMessage:
      'Record the device, browser and operating system participants use when they take part in this project, with a device ID that is the same for one device within the project. This helps spot one person taking part several times. IP addresses are not stored.',
  },
});
