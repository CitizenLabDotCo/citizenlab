# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Export::Pdf::InputResponsesGenerator do
  let(:phase) { create(:native_survey_phase) }
  let(:cover) do
    { include: false, title: '', subtitle: '', date: '', prepared_by: '', notes: '' }
  end

  before do
    create(:idea_status_proposed)
    create_list(:native_survey_response, 2, project: phase.project, creation_phase: phase)
  end

  describe 'on_progress' do
    it 'is called once per input' do
      progress_ticks = 0
      generator = described_class.new(phase, cover: cover, on_progress: -> { progress_ticks += 1 })

      allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf) do |_client, html|
        expect(html).to be_present
        StringIO.new('%PDF-1.4')
      end

      generator.generate_pdf
      expect(progress_ticks).to eq(2)
    end

    it 'is not called when rendering only the cover' do
      progress_ticks = 0
      generator = described_class.new(
        phase, cover: cover, cover_only: true, on_progress: -> { progress_ticks += 1 }
      )

      allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf).and_return(StringIO.new('%PDF-1.4'))

      generator.generate_pdf
      expect(progress_ticks).to eq(0)
    end
  end

  describe 'rendering' do
    let(:html) { [] }

    before do
      allow_any_instance_of(GotenbergClient).to receive(:render_html_to_pdf) do |_client, rendered|
        html << rendered
        StringIO.new('%PDF-1.4')
      end
    end

    it 'numbers a slice of respondents from the offset, with the given total' do
      inputs = described_class.ordered_inputs(phase).offset(1).limit(1)
      described_class.new(phase, cover: cover, inputs: inputs, number_offset: 100, total: 250).generate_pdf

      expect(html.first).to include('101')
      expect(html.first).not_to include('001')
      expect(html.first).to include(I18n.t('pdf_export.input_responses.response_count', count: 250))
    end

    it 'leaves out the footer when show_footer is false' do
      described_class.new(phase, cover: cover, show_footer: false).generate_pdf

      expect(html.first).not_to include('class="footer"')
    end

    context 'with an unanswered form question and an unanswered user field' do
      before do
        custom_form = create(:custom_form, participation_context: phase)
        create(:custom_field_page, resource: custom_form)
        create(:custom_field, resource: custom_form, key: 'q_text', title_multiloc: { 'en' => 'Favourite park' })
        create(:custom_field, key: 'residence', title_multiloc: { 'en' => 'Residence' })
      end

      it 'drops only the form question by default' do
        described_class.new(phase, cover: cover).generate_pdf

        expect(html.first).not_to include('Favourite park')
        expect(html.first).to include('Residence')
      end

      it 'shows both when hide_unanswered is false' do
        described_class.new(phase, cover: cover, hide_unanswered: false).generate_pdf

        expect(html.first).to include('Favourite park', 'Residence')
      end
    end
  end
end
