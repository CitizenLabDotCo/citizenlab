import React from 'react';

import moment from 'moment-timezone';

import Button from 'design-system/Button';
import Link from 'design-system/Link';
import StatusBadge from 'design-system/StatusBadge';
import Text from 'design-system/Text';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { IEmailCampaignData } from 'api/campaigns/email/types';
import { isEmailCampaignDraft } from 'api/campaigns/email/util';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import emailMessages from 'components/admin/Email/messages';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './SectionPages.module.css';

interface Props {
  campaign: IEmailCampaignData;
  projectId: string;
}

const CampaignRow = ({ campaign, projectId }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: tenant } = useAppConfiguration();
  // Open rates mean little when the emails go out through another server.
  const isCustomSmtp = useFeatureFlag({ name: 'custom_smtp' });
  const timeZone = tenant?.data.attributes.settings.core.timezone || 'UTC';

  const { scheduled_at, updated_at, delivery_stats, deliveries_count } =
    campaign.attributes;
  const isDraft = isEmailCampaignDraft(campaign);
  const isSent = !isDraft && !scheduled_at;
  const href = `/admin/projects/${projectId}/messaging/${campaign.id}`;
  const format = (date: string) => moment(date).tz(timeZone).format('LLL');
  const openedPercent = Math.round(
    ((delivery_stats?.opened || 0) / (delivery_stats?.total || 1)) * 100
  );

  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <Link href={href}>
          {localize(campaign.attributes.subject_multiloc)}
        </Link>
        <div className={styles.meta}>
          <StatusBadge status={isSent ? 'published' : 'draft'}>
            {formatMessage(
              isSent
                ? emailMessages.sent
                : scheduled_at
                ? emailMessages.scheduled
                : emailMessages.draft
            )}
          </StatusBadge>
          {scheduled_at && !isSent && (
            <Text variant="small" tone="secondary">
              {format(scheduled_at)}
            </Text>
          )}
          {isSent && (
            <Text variant="small" tone="secondary">
              {[
                formatMessage(messages.sentTo, { count: deliveries_count }),
                // The old list shows this date too: campaigns keep no sent date.
                format(updated_at),
                ...(isCustomSmtp
                  ? []
                  : [
                      formatMessage(messages.openedShare, {
                        percent: openedPercent,
                      }),
                    ]),
              ].join(' · ')}
            </Text>
          )}
        </div>
      </div>
      <Button
        variant="secondary"
        size={32}
        icon={isSent ? 'eye-16' : 'square-pen-16'}
        href={href}
      >
        {formatMessage(
          isSent ? emailMessages.statsButton : emailMessages.manageButtonLabel
        )}
      </Button>
    </li>
  );
};

export default CampaignRow;
