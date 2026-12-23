import React from 'react';

import { colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useVerificationMethod from 'api/id_methods/useVerificationMethod';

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
  if (!firstVerificationMethod) return null;

  // Residents can't use an employee-only method, so don't point out that they
  // are not verified.
  if (!isVerified && firstVerificationMethod.data.attributes.employee_only) {
    return null;
  }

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
