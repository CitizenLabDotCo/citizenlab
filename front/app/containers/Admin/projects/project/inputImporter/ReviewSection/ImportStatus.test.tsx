import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import ImportStatus from './ImportStatus';

// The bar needs IntersectionObserver, which jsdom lacks.
jest.mock('components/UI/ProgressBar', () => () => null);

const errors = [{ error: 'bulk_import_pdf_forms_not_read', value: '2 (2)' }];

describe('ImportStatus', () => {
  it('keeps showing the progress while importing, with the errors so far', () => {
    render(
      <ImportStatus
        importing={true}
        hasErrors={true}
        progress={5}
        total={50}
        errorCount={1}
        errors={errors}
      />
    );

    expect(screen.getByText('Importing (5/50)')).toBeInTheDocument();
    expect(screen.queryByText(/could not be imported/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Form number \(pages\): 2 \(2\)/)
    ).toBeInTheDocument();
  });

  it('shows the summary once the import is done', () => {
    render(
      <ImportStatus
        importing={false}
        hasErrors={true}
        progress={50}
        total={50}
        errorCount={1}
        errors={errors}
      />
    );

    expect(
      screen.getByText(
        'Imported 49 of 50 inputs. 1 could not be imported due to errors.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText('Importing (50/50)')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Form number \(pages\): 2 \(2\)/)
    ).toBeInTheDocument();
  });
});
