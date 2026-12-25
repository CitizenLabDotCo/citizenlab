import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import VerificationBadge from './VerificationBadge';

const hiddenMethod = {
  attributes: { verification_method: true, prompt_verification: false },
};
const promptedMethod = {
  attributes: { verification_method: true, prompt_verification: true },
};
let mockIdMethods = [promptedMethod];

jest.mock('api/id_methods/useVerificationMethod', () =>
  jest.fn(() => ({ data: { data: mockIdMethods[0] } }))
);

jest.mock('api/id_methods/useIdMethods', () =>
  jest.fn(() => ({ data: { data: mockIdMethods } }))
);

describe('VerificationBadge', () => {
  it('tells users that they are not verified', () => {
    mockIdMethods = [promptedMethod];
    render(<VerificationBadge isVerified={false} />);
    expect(screen.getByText('Unverified')).toBeInTheDocument();
  });

  it('tells users that they are not verified when only some methods are hidden', () => {
    mockIdMethods = [hiddenMethod, promptedMethod];
    render(<VerificationBadge isVerified={false} />);
    expect(screen.getByText('Unverified')).toBeInTheDocument();
  });

  describe('when the verification method is hidden', () => {
    beforeEach(() => {
      mockIdMethods = [hiddenMethod];
    });

    it('shows nothing to users who are not verified', () => {
      render(<VerificationBadge isVerified={false} />);
      expect(screen.queryByText('Unverified')).not.toBeInTheDocument();
    });

    it('still tells verified users that they are verified', () => {
      render(<VerificationBadge isVerified />);
      expect(screen.getByText('Verified')).toBeInTheDocument();
    });
  });
});
