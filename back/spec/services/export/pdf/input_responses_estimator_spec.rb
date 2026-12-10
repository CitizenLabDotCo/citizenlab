# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Export::Pdf::InputResponsesEstimator do
  subject(:estimator) { described_class.new(phase) }

  let(:phase) { create(:native_survey_phase) }

  # A real PDF with the given number of blank pages, as Gotenberg would return it.
  def pdf_with_pages(count)
    pdf = CombinePDF.new
    count.times { pdf << CombinePDF.create_page }
    Tempfile.new(['gotenberg', '.pdf']).tap do |file|
      file.binmode
      file.write(pdf.to_pdf)
      file.rewind
    end
  end

  # The ids of the inputs the sample render was given, in render order.
  def sampled_ids
    ids = nil
    allow(Export::Pdf::InputResponsesGenerator).to receive(:new).and_wrap_original do |original, *args, **kwargs|
      ids = kwargs[:inputs].map(&:id)
      original.call(*args, **kwargs)
    end
    allow_any_instance_of(Export::Pdf::InputResponsesGenerator).to receive(:generate_pdf).and_return(pdf_with_pages(1))
    estimator.pages
    ids
  end

  before { create(:idea_status_proposed) }

  context 'without responses' do
    it 'estimates 0 pages without rendering' do
      expect_any_instance_of(Export::Pdf::InputResponsesGenerator).not_to receive(:generate_pdf)

      expect(estimator.responses).to eq 0
      expect(estimator.pages).to eq 0
      expect(estimator.split?).to be false
    end
  end

  context 'with fewer responses than the sample size' do
    before { create_list(:native_survey_response, 4, project: phase.project, creation_phase: phase) }

    it 'counts the pages of all responses' do
      allow_any_instance_of(Export::Pdf::InputResponsesGenerator).to receive(:generate_pdf).and_return(pdf_with_pages(6))

      expect(estimator.responses).to eq 4
      expect(estimator.pages).to eq 6
    end

    it 'does not split, without rendering a sample' do
      stub_const("#{described_class}::SINGLE_PDF_MAX_PAGES", 0)
      expect_any_instance_of(Export::Pdf::InputResponsesGenerator).not_to receive(:generate_pdf)

      expect(estimator.split?).to be false
    end

    it 'samples every response' do
      expect(sampled_ids).to eq Export::Pdf::InputResponsesGenerator.ordered_inputs(phase).pluck(:id)
    end
  end

  context 'with more responses than the sample size' do
    before do
      create_list(:native_survey_response, 10, project: phase.project, creation_phase: phase)
      stub_const("#{described_class}::SAMPLE_SIZE", 4)
    end

    it 'renders a short sample and extrapolates, rounding up' do
      generator = instance_double(Export::Pdf::InputResponsesGenerator)
      allow(Export::Pdf::InputResponsesGenerator).to receive(:new).and_return(generator)
      allow(generator).to receive(:generate_pdf)
        .with(timeout: GotenbergClient::DEFAULT_TIMEOUT_SECONDS)
        .and_return(pdf_with_pages(7))

      expect(estimator.pages).to eq 18 # 7 pages for 4 responses -> 17.5 for 10
      expect(Export::Pdf::InputResponsesGenerator).to have_received(:new)
        .with(phase, hash_including(inputs: satisfy { |inputs| inputs.size == 4 }, show_footer: false))
    end

    it 'samples responses spread over the whole set, not the first ones' do
      ids = Export::Pdf::InputResponsesGenerator.ordered_inputs(phase).pluck(:id)

      expect(sampled_ids).to eq ids.values_at(0, 2, 5, 7) # Every 2.5th of 10.
    end

    it 'renders the sample with the given timeout' do
      allow_any_instance_of(Export::Pdf::InputResponsesGenerator).to receive(:generate_pdf)
        .with(timeout: GotenbergClient::JOB_TIMEOUT_SECONDS)
        .and_return(pdf_with_pages(7))

      expect(described_class.new(phase, timeout: GotenbergClient::JOB_TIMEOUT_SECONDS).pages).to eq 18
    end

    it 'splits above the single PDF limit' do
      stub_const("#{described_class}::SINGLE_PDF_MAX_PAGES", 17)
      allow_any_instance_of(Export::Pdf::InputResponsesGenerator).to receive(:generate_pdf).and_return(pdf_with_pages(7))

      expect(estimator.split?).to be true
    end

    it 'does not split at or below the limit' do
      stub_const("#{described_class}::SINGLE_PDF_MAX_PAGES", 18)
      allow_any_instance_of(Export::Pdf::InputResponsesGenerator).to receive(:generate_pdf).and_return(pdf_with_pages(7))

      expect(estimator.split?).to be false
    end

    describe '#respondents_per_part' do
      using RSpec::Parameterized::TableSyntax

      # 10 responses, sample of 4: sample_pages 7 -> 18 pages, 1 -> 3 pages.
      where(:sample_pages, :part_max_pages, :respondents_per_part) do
        7 | 5 | 2 # Long answers: 1.8 pages each.
        1 | 2 | 6 # Short answers: several per page, more respondents than pages.
        7 | 1 | 1 # A respondent longer than the limit still gets a part.
      end

      with_them do
        it 'fits as many respondents as the part page limit allows' do
          stub_const("#{described_class}::PART_MAX_PAGES", part_max_pages)
          allow_any_instance_of(Export::Pdf::InputResponsesGenerator).to receive(:generate_pdf)
            .and_return(pdf_with_pages(sample_pages))

          expect(estimator.respondents_per_part).to eq respondents_per_part
        end
      end
    end
  end
end
