import React from 'react';

import { useForm, FormProvider } from 'react-hook-form';

import { IFlatCustomField } from 'api/custom_fields/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ImageMultichoiceField from './index';

const question: IFlatCustomField = {
  id: 'surface-id',
  type: 'custom_field',
  key: 'surface',
  title_multiloc: { en: 'Which surface fits the square best?' },
  description_multiloc: {},
  input_type: 'multiselect_image',
  required: false,
  answers_visible_to: 'moderators',
  show_as_filter: false,
  enabled: true,
  ordering: 0,
  created_at: '',
  updated_at: '',
  logic: {},
  options: [
    { key: 'cobbles', title_multiloc: { en: 'Cobbles' } },
    { key: 'grass', title_multiloc: { en: 'Grass' } },
  ],
};

const renderComponent = (
  defaultValues: Record<string, unknown>,
  disabled = false,
  field = question
) => {
  const Wrapper = () => {
    const methods = useForm({ defaultValues });

    return (
      <FormProvider {...methods}>
        <ImageMultichoiceField question={field} disabled={disabled} />
      </FormProvider>
    );
  };

  render(<Wrapper />);
};

describe('ImageMultichoiceField', () => {
  it('checks a clicked option', async () => {
    renderComponent({ [question.key]: ['cobbles'] });
    const [cobbles, grass] = screen.getAllByRole('checkbox');

    await userEvent.click(grass);

    expect(cobbles).toBeChecked();
    expect(grass).toBeChecked();
  });

  it('ignores clicks when disabled', async () => {
    renderComponent({ [question.key]: ['cobbles'] }, true);
    const [cobbles, grass] = screen.getAllByRole('checkbox');

    await userEvent.click(grass);

    expect(cobbles).toBeChecked();
    expect(grass).not.toBeChecked();
    expect(grass).toBeDisabled();
  });

  describe('with a maximum', () => {
    const limited = (maximum: number): IFlatCustomField => ({
      ...question,
      select_count_enabled: true,
      maximum_select_count: maximum,
      options: [
        ...(question.options ?? []),
        { key: 'gravel', title_multiloc: { en: 'Gravel' } },
      ],
    });

    it('locks the other tiles once the maximum is reached', async () => {
      renderComponent({ [question.key]: ['cobbles'] }, false, limited(2));
      const [, grass, gravel] = screen.getAllByRole('checkbox');

      await userEvent.click(grass);
      await userEvent.click(gravel);

      expect(gravel).toBeDisabled();
      expect(gravel).not.toBeChecked();
    });

    it('unlocks the tiles when one is taken off', async () => {
      renderComponent(
        { [question.key]: ['cobbles', 'grass'] },
        false,
        limited(2)
      );
      const [cobbles, , gravel] = screen.getAllByRole('checkbox');

      await userEvent.click(cobbles);

      expect(gravel).toBeEnabled();
    });

    it('replaces the pick at a maximum of 1', async () => {
      renderComponent({ [question.key]: ['cobbles'] }, false, limited(1));
      const [cobbles, grass] = screen.getAllByRole('checkbox');

      await userEvent.click(grass);

      expect(cobbles).not.toBeChecked();
      expect(grass).toBeChecked();
    });

    it('lets an answer saved over the maximum come back under it', async () => {
      renderComponent(
        { [question.key]: ['cobbles', 'grass', 'gravel'] },
        false,
        limited(2)
      );
      const [, , gravel] = screen.getAllByRole('checkbox');

      await userEvent.click(gravel);

      expect(gravel).not.toBeChecked();
    });
  });
});
