import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import VerificationStatus from '.';

let mockEmployeeOnly = false;
let mockVerified = false;

jest.mock('api/id_methods/useVerificationMethod', () =>
  jest.fn(() => ({
    data: { data: { attributes: { employee_only: mockEmployeeOnly } } },
  }))
);

jest.mock('api/me/useAuthUser', () =>
  jest.fn(() => ({
    data: { data: { id: 'user-id', attributes: { verified: mockVerified } } },
  }))
);

jest.mock('components/Avatar', () => () => <div />);

describe('VerificationStatus', () => {
  beforeEach(() => {
    mockEmployeeOnly = false;
    mockVerified = false;
  });

  it('asks users who are not verified to verify', () => {
    render(<VerificationStatus />);
    expect(
      screen.getByRole('button', { name: 'Verify now' })
    ).toBeInTheDocument();
  });

  describe('when the verification method is employee-only', () => {
    beforeEach(() => {
      mockEmployeeOnly = true;
    });

    it('does not ask users who are not verified to verify', () => {
      render(<VerificationStatus />);
      expect(
        screen.queryByRole('button', { name: 'Verify now' })
      ).not.toBeInTheDocument();
    });

    it('still lets verified users update their verification', () => {
      mockVerified = true;
      render(<VerificationStatus />);
      expect(
        screen.getByText('You are a verified citizen')
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', {
          name: 'Please click here to update your verification.',
        })
      ).toBeInTheDocument();
    });
  });
});
