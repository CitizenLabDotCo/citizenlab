import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import customFormKeys from 'api/custom_form/keys';
import phasesKeys from 'api/phases/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import customFieldsKeys from './keys';
import { ICustomFieldResponse, ICustomFields } from './types';

type IUpdateCustomFieldProperties = {
  projectId: string;
  phaseId?: string;
  customFields: (Omit<
    ICustomFieldResponse,
    'type' | 'attributes' | 'relationships' | 'id'
  > & {
    id?: string;
  })[];
  customForm: {
    saveType: 'auto' | 'manual' | 'schema';
    openedAt?: string;
    fieldsLastUpdatedAt?: string;
  };
};

const updateCustomField = async ({
  projectId,
  phaseId,
  customFields,
  customForm,
}: IUpdateCustomFieldProperties) => {
  const apiEndpoint = phaseId
    ? `phases/${phaseId}/custom_fields/update_all`
    : `projects/${projectId}/custom_fields/update_all`;
  // Responds with all of the form's fields, as the index does.
  return fetcher<ICustomFields>({
    path: `/${apiEndpoint}`,
    action: 'patch',
    body: {
      custom_fields: customFields,
      form_save_type: customForm.saveType,
      form_opened_at: customForm.openedAt,
      fields_last_updated_at: customForm.fieldsLastUpdatedAt,
    },
  });
};

const useUpdateCustomField = () => {
  const queryClient = useQueryClient();
  return useMutation<ICustomFields, CLErrors, IUpdateCustomFieldProperties>({
    mutationFn: updateCustomField,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: customFieldsKeys.lists() });

      queryClient.invalidateQueries({
        queryKey: customFormKeys.item({
          projectId: variables.projectId,
        }),
      });

      if (variables.phaseId) {
        queryClient.invalidateQueries({
          queryKey: customFormKeys.item({
            projectId: variables.projectId,
            phaseId: variables.phaseId,
          }),
        });

        queryClient.invalidateQueries({
          queryKey: phasesKeys.item({ phaseId: variables.phaseId }),
        });
      }
    },
  });
};

export default useUpdateCustomField;
