import { defineMessages } from 'react-intl';

export default defineMessages({
  deliveryStatus_sent: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_sent',
    defaultMessage: 'Sent',
  },
  deliveryStatus_failed: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_failed',
    defaultMessage: 'Failed',
  },
  deliveryStatus_accepted: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_accepted',
    defaultMessage: 'Accepted',
  },
  deliveryStatus_delivered: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_delivered',
    defaultMessage: 'Delivered',
  },
  deliveryStatus_opened: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_opened',
    defaultMessage: 'Opened',
  },
  deliveryStatus_clicked: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_clicked',
    defaultMessage: 'Clicked',
  },
  deliveryStatus_bounced: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_bounced',
    defaultMessage: 'Bounced',
  },
  deliveryStatus_openedTooltip: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_openedTooltip',
    defaultMessage:
      'This shows how many recipients opened the email. Please note that some security systems (like Microsoft Defender) may pre-load content for scanning, which can result in false opens.',
  },
  deliveryStatus_clickedTooltip: {
    id: 'app.components.Admin.Campaigns.deliveryStatus_clickedTooltip2',
    defaultMessage:
      'This shows how many recipients clicked a link in the email. Please note that some security systems may follow links automatically to scan them, which can result in false clicks.',
  },
  recipientsTitle: {
    id: 'app.components.Admin.Campaigns.recipientsTitle',
    defaultMessage: 'Recipients',
  },
  campaignDeletionConfirmation: {
    id: 'app.components.Admin.Campaigns.campaignDeletionConfirmation',
    defaultMessage: 'Are you sure?',
  },
  deleteCampaignButton: {
    id: 'app.components.Admin.Campaigns.deleteCampaignButton',
    defaultMessage: 'Delete campaign',
  },
  sent: {
    id: 'app.components.Admin.Campaigns.sent',
    defaultMessage: 'Sent',
  },
  statsButton: {
    id: 'app.components.Admin.Campaigns.statsButton',
    defaultMessage: 'Statistics',
  },
  draft: {
    id: 'app.components.Admin.Campaigns.draft',
    defaultMessage: 'Draft',
  },
  manageButtonLabel: {
    id: 'app.components.Admin.Campaigns.manageButtonLabel',
    defaultMessage: 'Manage',
  },
  opened: {
    id: 'app.components.Admin.Campaigns.opened',
    defaultMessage: 'Opened',
  },
  clicked: {
    id: 'app.components.Admin.Campaigns.clicked',
    defaultMessage: 'Clicked',
  },
  project: {
    id: 'app.components.Admin.Campaigns.project',
    defaultMessage: 'Project',
  },
  to: {
    id: 'app.components.Admin.Campaigns.to',
    defaultMessage: 'To',
  },
  from: {
    id: 'app.components.Admin.Campaigns.from',
    defaultMessage: 'From',
  },
  reply_to: {
    id: 'app.components.Admin.Campaigns.reply_to',
    defaultMessage: 'Reply-To',
  },
  subject: {
    id: 'app.components.Admin.Campaigns.subject',
    defaultMessage: 'Subject',
  },
  scheduled: {
    id: 'app.components.Admin.Campaigns.scheduled',
    defaultMessage: 'Scheduled',
  },
  campaignDeleteConfirmation: {
    id: 'app.components.Admin.Campaigns.campaignDeleteConfirmation',
    defaultMessage: 'Are you sure you want to delete this campaign?',
  },
  campaignDeleteWarning: {
    id: 'app.components.Admin.Campaigns.campaignDeleteWarning',
    defaultMessage: 'This action cannot be undone.',
  },
  cancel: {
    id: 'app.components.Admin.Campaigns.cancel',
    defaultMessage: 'Cancel',
  },
  sendStillRunning: {
    id: 'app.components.Admin.Campaigns.sendStillRunning',
    defaultMessage:
      'Sending is taking longer than expected, and the email may still be on its way. This page will update when it has been sent. Please check back in a few minutes before trying again.',
  },
  sendUnconfirmed: {
    id: 'app.components.Admin.Campaigns.sendUnconfirmed',
    defaultMessage:
      "We couldn't confirm that the email was sent. Reload the page to check before trying again.",
  },
  sendFailed: {
    id: 'app.components.Admin.Campaigns.sendFailed',
    defaultMessage: 'The email could not be sent. Please try again.',
  },
});
