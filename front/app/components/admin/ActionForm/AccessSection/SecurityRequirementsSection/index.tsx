// Extra proof required *on top of* signing in. Deliberately separate from the
// sign-in methods above: a platform can let people in by email, SMS or SSO
// without demanding any of these, and each of these can be demanded whichever
// way the participant signed in.

import React, { useContext } from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';

import { IPermissionData } from 'api/permissions/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { useIntl } from 'utils/cl-intl';

import DesignSystemContext from '../../DesignSystemContext';
import { useVisibleSecurityRequirements } from '../../logic';
import actionFormMessages from '../../messages';
import { Changes } from '../../types';
import { Expander } from '../../ui';

import messages from './messages';
import MethodRow from './MethodRows/MethodRow';
import PasswordRow from './MethodRows/PasswordRow';
import PhoneUpsellRow from './MethodRows/PhoneUpsellRow';

interface Props {
  permission: IPermissionData;
  onChange: (changes: Changes) => void;
}

const SecurityRequirementsSection = ({ permission, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const { attributes } = permission;

  const passwordLoginEnabled = useFeatureFlag({ name: 'password_login' });
  const smsLoginEnabled = useFeatureFlag({ name: 'sms_login' });
  const visibleToggles = useVisibleSecurityRequirements();
  const designSystem = useContext(DesignSystemContext);

  if (!visibleToggles) return null;

  const {
    email: showEmail,
    phone: showPhone,
    verification: showVerification,
    password: showPassword,
    phoneUpsell: showPhoneUpsell,
  } = visibleToggles;

  // Only what is both offered here and actually switched on belongs in the
  // collapsed summary, in its short form — the full sentences below are too
  // long to line up on one row.
  const activeLabels: string[] = [];
  if (showPassword && attributes.require_password) {
    activeLabels.push(formatMessage(actionFormMessages.password));
  }
  if (showEmail && attributes.require_confirmed_email) {
    activeLabels.push(formatMessage(actionFormMessages.confirmedEmail));
  }
  if (showPhone && attributes.require_confirmed_phone_number) {
    activeLabels.push(formatMessage(actionFormMessages.confirmedPhone));
  }
  if (showVerification && attributes.require_verification) {
    activeLabels.push(formatMessage(actionFormMessages.verification));
  }

  // The phone upsell cannot show on its own: it needs password login, which
  // already shows the password row.
  if (!showEmail && !showPhone && !showVerification && !showPassword) {
    return null;
  }

  const expander = (
    <Expander
      icon="shield-checkered"
      panelIcon="shield-16"
      title={formatMessage(messages.securityChecks)}
      summary={
        activeLabels.length
          ? activeLabels.join(' · ')
          : formatMessage(messages.none)
      }
      defaultOpen={false}
    >
      {showPassword && (
        <PasswordRow
          enabled={attributes.require_password}
          onChange={(enabled) => onChange({ require_password: enabled })}
        />
      )}

      {showEmail && (
        <MethodRow
          icon="email"
          panelIcon="mail-16"
          label={formatMessage(actionFormMessages.requireConfirmedEmail)}
          description={formatMessage(
            passwordLoginEnabled
              ? messages.emailMethodDescriptionWithPasswordLogin
              : messages.emailMethodDescription
          )}
          enabled={attributes.require_confirmed_email}
          expiry={attributes.confirmed_email_expiry}
          verb="Re-confirm"
          onChange={({ enabled, expiry }) =>
            onChange({
              require_confirmed_email: enabled,
              confirmed_email_expiry: expiry,
            })
          }
        />
      )}

      {showPhone && (
        <MethodRow
          icon="tablet"
          panelIcon="smartphone-16"
          label={formatMessage(actionFormMessages.requireConfirmedPhoneNumber)}
          // Without SMS login nobody signs up by phone, so the check is
          // simply "everyone or nobody" — the conditional wording would only
          // confuse.
          description={formatMessage(
            smsLoginEnabled
              ? messages.phoneMethodDescriptionWithSmsLogin
              : messages.phoneMethodDescription
          )}
          enabled={attributes.require_confirmed_phone_number}
          expiry={attributes.confirmed_phone_number_expiry}
          verb="Re-confirm"
          onChange={({ enabled, expiry }) =>
            onChange({
              require_confirmed_phone_number: enabled,
              confirmed_phone_number_expiry: expiry,
            })
          }
        />
      )}

      {showPhoneUpsell && <PhoneUpsellRow />}

      {showVerification && (
        <MethodRow
          icon="shield-checkered"
          panelIcon="shield-16"
          label={formatMessage(actionFormMessages.requireIdentityVerification)}
          description={formatMessage(messages.verificationMethodDescription)}
          enabled={attributes.require_verification}
          expiry={attributes.verification_expiry}
          verb="Re-verify"
          onChange={({ enabled, expiry }) =>
            onChange({
              require_verification: enabled,
              verification_expiry: expiry,
            })
          }
        />
      )}
    </Expander>
  );

  // In the redesigned back office the card draws the line between sections.
  if (designSystem) return expander;

  return <Box borderBottom={`1px solid ${colors.divider}`}>{expander}</Box>;
};

export default SecurityRequirementsSection;
