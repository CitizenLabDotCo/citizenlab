import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import VerificationBadge from './VerificationBadge';

let mockEmployeeOnly = false;

jest.mock('api/id_methods/useVerificationMethod', () =>
  jest.fn(() => ({
    data: { data: { attributes: { employee_only: mockEmployeeOnly } } },
  }))
);

describe('VerificationBadge', () => {
  it('tells users that they are not verified', () => {
    mockEmployeeOnly = false;
    render(<VerificationBadge isVerified={false} />);
    expect(screen.getByText('Unverified')).toBeInTheDocument();
  });

  describe('when the verification method is employee-only', () => {
    beforeEach(() => {
      mockEmployeeOnly = true;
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
