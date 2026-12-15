import React from 'react';

import { IUser } from 'api/users/types';

import { render } from 'utils/testUtils/rtl';

import UserMenuDropdown from './UserMenuDropdown';

let mockPermitted = true;
let mockEmailAction: string | null = null;
let mockPhoneAction: string | null = null;

jest.mock(
  'api/authentication/authentication_requirements/useAuthenticationRequirements',
  () =>
    jest.fn(() => ({
      data: {
        data: {
          attributes: {
            permitted: mockPermitted,
            disabled_reason: null,
            requirements: {
              authentication: {
                permitted_by: 'users',
                missing_user_attributes: [],
                email_action_required: mockEmailAction,
                phone_action_required: mockPhoneAction,
              },
              verification: false,
              custom_fields: {},
              onboarding: false,
              group_membership: false,
            },
          },
        },
      },
    }))
);

jest.mock('utils/permissions', () => ({
  usePermission: jest.fn(() => false),
}));

jest.mock('api/authentication/sign_in_out/signOut', () => jest.fn());

const authUser = { data: { id: 'user-id' } } as IUser;

const renderDropdown = () =>
  render(
    <UserMenuDropdown
      toggleDropdown={jest.fn()}
      closeDropdown={jest.fn()}
      authUser={authUser}
      opened
    />
  );

const exists = (id: string) => !!document.querySelector(`#${id}`);

describe('UserMenuDropdown', () => {
  beforeEach(() => {
    mockPermitted = true;
    mockEmailAction = null;
    mockPhoneAction = null;
  });

  it('shows my profile and settings when the profile is complete', () => {
    renderDropdown();

    expect(exists('e2e-my-ideas-page-link')).toBe(true);
    expect(exists('e2e-profile-edit-link')).toBe(true);
    expect(exists('e2e-complete-registration-link')).toBe(false);
  });

  it('still shows my profile and settings when the profile is incomplete', () => {
    mockPermitted = false;
    renderDropdown();

    expect(exists('e2e-complete-registration-link')).toBe(true);
    expect(exists('e2e-my-ideas-page-link')).toBe(true);
    expect(exists('e2e-profile-edit-link')).toBe(true);
    expect(exists('e2e-sign-out-link')).toBe(true);
  });

  it('shows confirm email next to my profile and settings when an email confirmation is pending', () => {
    mockPermitted = false;
    mockEmailAction = 'confirm_new_email';
    renderDropdown();

    expect(exists('e2e-confirm-email-link')).toBe(true);
    expect(exists('e2e-complete-registration-link')).toBe(false);
    expect(exists('e2e-my-ideas-page-link')).toBe(true);
    expect(exists('e2e-profile-edit-link')).toBe(true);
  });

  it('shows confirm phone next to my profile and settings when a phone confirmation is pending', () => {
    mockPermitted = false;
    mockPhoneAction = 'confirm_new_phone';
    renderDropdown();

    expect(exists('e2e-confirm-phone-link')).toBe(true);
    expect(exists('e2e-complete-registration-link')).toBe(false);
    expect(exists('e2e-my-ideas-page-link')).toBe(true);
    expect(exists('e2e-profile-edit-link')).toBe(true);
  });
});
