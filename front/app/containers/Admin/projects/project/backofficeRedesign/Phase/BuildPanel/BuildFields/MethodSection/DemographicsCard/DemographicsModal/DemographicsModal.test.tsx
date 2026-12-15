import React from 'react';

import { permissionsData } from 'api/permissions/__mocks__/usePermissions';
import { CustomFieldsBehavior, IPermissionData } from 'api/permissions/types';
import { permissionsPhaseCustomFieldsData } from 'api/permissions_phase_custom_fields/__mocks__/usePermissionsPhaseCustomFields';
import { IPermissionsPhaseCustomFieldData } from 'api/permissions_phase_custom_fields/types';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import DemographicsModal from '.';

const permission = (behavior: CustomFieldsBehavior): IPermissionData => ({
  ...permissionsData[0],
  id: 'permission-id',
  attributes: {
    ...permissionsData[0].attributes,
    action: 'posting_idea',
    inherited: false,
    custom_fields_behavior: behavior,
    permitted_by: 'admins_moderators',
    require_name: false,
    user_fields_in_form_descriptor: {
      value: false,
      locked: false,
      explanation: null,
    },
  },
});

const question = (
  customFieldId: string,
  required: boolean
): IPermissionsPhaseCustomFieldData => {
  const base = permissionsPhaseCustomFieldsData[0];
  return {
    ...base,
    id: `question-${customFieldId}`,
    attributes: {
      ...base.attributes,
      required,
      lock: null,
      title_multiloc: { en: customFieldId },
    },
    relationships: {
      ...base.relationships,
      custom_field: {
        data: { ...base.relationships.custom_field.data, id: customFieldId },
      },
    },
  };
};

let mockPermission: IPermissionData;
let mockQuestions: {
  data?: { data: IPermissionsPhaseCustomFieldData[] };
  isError: boolean;
};
const mockRefetch = jest.fn();
const mockFetchQuestions = jest.fn();
const mockUpdate = jest.fn();

jest.mock('api/phase_permissions/usePhasePermissions', () => () => ({
  data: { data: [mockPermission] },
}));
jest.mock('api/phase_permissions/useUpdatePhasePermission', () => () => ({
  mutateAsync: mockUpdate,
}));
jest.mock(
  'api/permissions_phase_custom_fields/usePermissionsPhaseCustomFields',
  () => ({
    __esModule: true,
    default: () => ({ ...mockQuestions, refetch: mockRefetch }),
    fetchPermissionsPhaseCustomFields: () => mockFetchQuestions(),
  })
);
jest.mock('api/user_custom_fields/useUserCustomFields', () => () => ({
  data: {
    data: ['birthyear', 'gender', 'domicile'].map((id) => ({
      id,
      attributes: { title_multiloc: { en: id }, enabled: true },
    })),
  },
}));
jest.mock('hooks/useFeatureFlag', () => () => true);
jest.mock(
  'hooks/useLocalize',
  () => () => (multiloc?: Record<string, string>) => multiloc?.en ?? ''
);
jest.mock(
  'components/admin/ActionForm/DataSection/DemographicSection/FieldSelectionModal',
  () => () => null
);

const renderModal = () =>
  render(
    <DemographicsModal
      phaseId="phase-id"
      actions={['posting_idea']}
      opened
      onClose={jest.fn()}
    />
  );

describe('DemographicsModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps which platform-wide questions are required when switching to custom ones', async () => {
    mockPermission = permission('global');
    mockPermission.attributes.inherited = true;
    const platformWide = [
      question('birthyear', true),
      question('gender', false),
    ];
    mockQuestions = { data: { data: platformWide }, isError: false };
    mockFetchQuestions.mockResolvedValue({ data: platformWide });
    renderModal();

    await userEvent.click(
      screen.getByRole('radio', {
        name: 'Customize which demographic questions should be asked',
      })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          overrideInherited: true,
          permission: { custom_fields_behavior: 'custom' },
          demographicQuestions: [
            { id: 'birthyear', required: true },
            { id: 'gender', required: false },
          ],
        })
      )
    );
  });

  it('does not let the custom questions change before the saved ones load', () => {
    mockPermission = permission('custom');
    mockQuestions = { data: undefined, isError: false };
    renderModal();

    expect(
      screen.queryByRole('button', { name: 'Add a demographic question' })
    ).not.toBeInTheDocument();
  });

  it('offers to load the saved questions again when they fail to load', async () => {
    mockPermission = permission('custom');
    mockQuestions = { data: undefined, isError: true };
    renderModal();

    expect(
      screen.queryByRole('button', { name: 'Add a demographic question' })
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('adds a question to the saved ones without removing them', async () => {
    mockPermission = permission('custom');
    const saved = [question('birthyear', true), question('gender', false)];
    mockQuestions = { data: { data: saved }, isError: false };
    mockFetchQuestions.mockResolvedValue({ data: saved });
    renderModal();

    await userEvent.click(
      screen.getByRole('button', { name: 'Add a demographic question' })
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: /domicile/ })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          demographicQuestions: [
            { id: 'birthyear', required: true },
            { id: 'gender', required: false },
            { id: 'domicile', required: false },
          ],
        })
      )
    );
  });
  it('retries the same ordered questions and required settings after a failed save', async () => {
    mockPermission = permission('custom');
    mockQuestions = {
      data: { data: [question('birthyear', true), question('gender', false)] },
      isError: false,
    };
    mockUpdate
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValueOnce({});
    renderModal();

    await userEvent.click(
      screen.getByRole('switch', { name: 'Require gender' })
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Move gender up' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/could not|try again/i);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(2));
    expect(mockUpdate.mock.calls[0]).toEqual(mockUpdate.mock.calls[1]);
    expect(mockUpdate.mock.calls[1][0].demographicQuestions).toEqual([
      { id: 'gender', required: true },
      { id: 'birthyear', required: true },
    ]);
  });
});
