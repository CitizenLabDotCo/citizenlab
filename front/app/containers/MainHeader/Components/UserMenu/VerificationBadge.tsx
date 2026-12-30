import React from 'react';

import { colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useIdMethods from 'api/id_methods/useIdMethods';
import useVerificationMethod from 'api/id_methods/useVerificationMethod';
import { isVerificationPrompted } from 'api/id_methods/utils';

import { FormattedMessage } from 'utils/cl-intl';

import messages from './messages';

const Badge = styled.div`
  color: #fff;
  font-size: 10px;
  line-height: normal;
  border-radius: ${(props) => props.theme.borderRadius};
  padding: 1px 6px;
  display: inline-block;
  text-transform: uppercase;
  text-align: center;
  font-weight: 600;
  margin-top: 2px;
  background-color: ${(props) => props.color};
`;

interface Props {
  isVerified: boolean;
}

const VerificationBadge = ({ isVerified }: Props) => {
  const { data: firstVerificationMethod } = useVerificationMethod();
  const { data: idMethods } = useIdMethods();
  if (!firstVerificationMethod) return null;

  // Only point out that users are not verified if the platform prompts them to verify.
  if (!isVerified && !isVerificationPrompted(idMethods)) return null;

  return (
    <Badge color={isVerified ? colors.success : colors.textSecondary}>
      {isVerified ? (
        <FormattedMessage {...messages.verified} />
      ) : (
        <FormattedMessage {...messages.unverified} />
      )}
    </Badge>
  );
};

export default VerificationBadge;
