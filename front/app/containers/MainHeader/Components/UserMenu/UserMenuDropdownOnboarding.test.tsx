import React from 'react';

import { IUser } from 'api/users/types';

import { render } from 'utils/testUtils/rtl';

import UserMenuDropdown from './UserMenuDropdown';

let mockPermitted = true;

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
                email_action_required: null,
                phone_action_required: null,
              },
              verification: false,
              custom_fields: {},
              onboarding: true,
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

describe('UserMenuDropdown with onboarding pending', () => {
  beforeEach(() => {
    mockPermitted = true;
  });

  it('offers complete onboarding next to my profile and settings when nothing else is outstanding', () => {
    renderDropdown();

    expect(exists('e2e-complete-onboarding-link')).toBe(true);
    expect(exists('e2e-my-ideas-page-link')).toBe(true);
    expect(exists('e2e-profile-edit-link')).toBe(true);
  });

  it('does not offer complete onboarding while the profile is incomplete', () => {
    mockPermitted = false;
    renderDropdown();

    expect(exists('e2e-complete-onboarding-link')).toBe(false);
    expect(exists('e2e-complete-registration-link')).toBe(true);
    expect(exists('e2e-my-ideas-page-link')).toBe(true);
    expect(exists('e2e-profile-edit-link')).toBe(true);
  });
});
