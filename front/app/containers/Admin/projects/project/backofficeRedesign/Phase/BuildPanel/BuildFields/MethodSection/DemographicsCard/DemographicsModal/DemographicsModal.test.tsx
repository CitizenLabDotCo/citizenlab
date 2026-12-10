import React from 'react';

import { CustomFieldsBehavior, IPermissionData } from 'api/permissions/types';
import { IPermissionsPhaseCustomFieldData } from 'api/permissions_phase_custom_fields/types';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import DemographicsModal from '.';

const permission = (behavior: CustomFieldsBehavior) =>
  ({
    id: 'permission-id',
    type: 'permission',
    attributes: {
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
  } as unknown as IPermissionData);

const question = (customFieldId: string, required: boolean) =>
  ({
    id: `question-${customFieldId}`,
    type: 'permissions_custom_field',
    attributes: { required, lock: null, title_multiloc: { en: customFieldId } },
    relationships: { custom_field: { data: { id: customFieldId } } },
  } as unknown as IPermissionsPhaseCustomFieldData);

let mockPermission: IPermissionData;
let mockQuestions: {
  data?: { data: IPermissionsPhaseCustomFieldData[] };
  isError: boolean;
};
const mockRefetch = jest.fn();
const mockFetchQuestions = jest.fn();
const mockAdd = jest.fn();
const mockDelete = jest.fn();

jest.mock('api/phase_permissions/usePhasePermissions', () => () => ({
  data: { data: [mockPermission] },
}));
jest.mock('api/phase_permissions/useOverridePhasePermission', () => () => ({
  mutateAsync: jest.fn(),
}));
jest.mock('api/phase_permissions/useUpdatePhasePermission', () => () => ({
  mutateAsync: jest.fn(),
}));
jest.mock(
  'api/permissions_phase_custom_fields/usePermissionsPhaseCustomFields',
  () => ({
    __esModule: true,
    default: () => ({ ...mockQuestions, refetch: mockRefetch }),
    fetchPermissionsPhaseCustomFields: () => mockFetchQuestions(),
  })
);
jest.mock(
  'api/permissions_phase_custom_fields/useAddPermissionsPhaseCustomField',
  () => () => ({ mutateAsync: mockAdd })
);
jest.mock(
  'api/permissions_phase_custom_fields/useDeletePermissionsPhaseCustomField',
  () => () => ({ mutateAsync: mockDelete })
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
    const platformWide = [
      question('birthyear', true),
      question('gender', false),
    ];
    mockQuestions = { data: { data: platformWide }, isError: false };
    // Once custom, the phase has only the questions saved on it: none yet.
    mockFetchQuestions
      .mockResolvedValueOnce({ data: platformWide })
      .mockResolvedValueOnce({ data: [] });
    renderModal();

    await userEvent.click(
      screen.getByRole('radio', {
        name: 'Customize which demographic questions should be asked',
      })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(mockAdd).toHaveBeenCalledTimes(2));
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({ custom_field_id: 'birthyear', required: true })
    );
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({ custom_field_id: 'gender', required: false })
    );
    expect(mockDelete).not.toHaveBeenCalled();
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

    await waitFor(() => expect(mockAdd).toHaveBeenCalledTimes(1));
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({ custom_field_id: 'domicile', required: false })
    );
    expect(mockDelete).not.toHaveBeenCalled();
  });
});
