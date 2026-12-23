import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import VerificationStatus from '.';

let mockVerified = false;

const employeeMethod = {
  attributes: { verification_method: true, employee_only: true },
};
const publicMethod = {
  attributes: { verification_method: true, employee_only: false },
};
let mockIdMethods = [publicMethod];

jest.mock('api/id_methods/useVerificationMethod', () =>
  jest.fn(() => ({ data: { data: mockIdMethods[0] } }))
);

jest.mock('api/id_methods/useIdMethods', () =>
  jest.fn(() => ({ data: { data: mockIdMethods } }))
);

jest.mock('api/me/useAuthUser', () =>
  jest.fn(() => ({
    data: { data: { id: 'user-id', attributes: { verified: mockVerified } } },
  }))
);

jest.mock('components/Avatar', () => () => <div />);

describe('VerificationStatus', () => {
  beforeEach(() => {
    mockIdMethods = [publicMethod];
    mockVerified = false;
  });

  it('asks users who are not verified to verify', () => {
    render(<VerificationStatus />);
    expect(
      screen.getByRole('button', { name: 'Verify now' })
    ).toBeInTheDocument();
  });

  it('asks users who are not verified to verify when only some methods are employee-only', () => {
    mockIdMethods = [employeeMethod, publicMethod];
    render(<VerificationStatus />);
    expect(
      screen.getByRole('button', { name: 'Verify now' })
    ).toBeInTheDocument();
  });

  describe('when the verification method is employee-only', () => {
    beforeEach(() => {
      mockIdMethods = [employeeMethod];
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
