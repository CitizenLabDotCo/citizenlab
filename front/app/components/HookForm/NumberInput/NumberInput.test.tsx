import React from 'react';

import { useForm, FormProvider, UseFormReturn } from 'react-hook-form';

import { act, render, screen, fireEvent, waitFor } from 'utils/testUtils/rtl';

import NumberInput, { parseNumber } from './';

type Values = { age?: number | null };

let form: UseFormReturn<Values>;

const Form = ({ defaultValues = {} }: { defaultValues?: Values }) => {
  form = useForm<Values>({ defaultValues });

  return (
    <FormProvider {...form}>
      <NumberInput name="age" placeholder="age" />
    </FormProvider>
  );
};

const input = () => screen.getByPlaceholderText('age') as HTMLInputElement;
const type = (value: string) =>
  fireEvent.change(input(), { target: { value } });

describe('NumberInput', () => {
  it('stores the typed answer as a number', () => {
    render(<Form />);

    type('18');
    expect(form.getValues('age')).toBe(18);

    type('2.5');
    expect(form.getValues('age')).toBe(2.5);
  });

  it('stores null when the field is emptied, and keeps it empty', () => {
    render(<Form defaultValues={{ age: 18 }} />);

    type('');
    expect(form.getValues('age')).toBeNull();
    expect(input().value).toBe('');
  });

  it('keeps the text as typed while it means the same number', () => {
    render(<Form />);

    type('1.0');
    expect(input().value).toBe('1.0');
    expect(form.getValues('age')).toBe(1);

    type('1.05');
    expect(form.getValues('age')).toBe(1.05);
  });

  it('shows an answer that was set elsewhere', async () => {
    render(<Form defaultValues={{ age: 42 }} />);
    expect(input().value).toBe('42');

    act(() => form.setValue('age', 7));
    await waitFor(() => expect(input().value).toBe('7'));

    act(() => form.setValue('age', null));
    await waitFor(() => expect(input().value).toBe(''));
  });

  it('shows an answer that is not a finite number as empty', () => {
    render(<Form defaultValues={{ age: NaN }} />);
    expect(input().value).toBe('');
  });
});

describe('parseNumber', () => {
  it('reads plain numbers and nothing else', () => {
    expect(parseNumber('-3.25')).toBe(-3.25);
    expect(parseNumber('0')).toBe(0);
    expect(parseNumber('')).toBeUndefined();
    expect(parseNumber('  ')).toBeUndefined();
    expect(parseNumber('-')).toBeUndefined();
  });
});
