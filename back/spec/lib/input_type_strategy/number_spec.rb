# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputTypeStrategy::Number do
  subject(:input_type_strategy) { described_class.new(custom_field) }

  let(:custom_field) { build(:custom_field_number) }

  its(:supports_average?) { is_expected.to be true }
  its(:supports_options?) { is_expected.to be false }
  its(:supports_other_option?) { is_expected.to be false }
  its(:supports_option_images?) { is_expected.to be false }
  its(:supports_follow_up?) { is_expected.to be false }
  its(:supports_text?) { is_expected.to be false }
  its(:supports_linear_scale?) { is_expected.to be false }
  its(:supports_linear_scale_labels?) { is_expected.to be false }
  its(:supports_matrix_statements?) { is_expected.to be false }
  its(:supports_single_selection?) { is_expected.to be false }
  its(:supports_multiple_selection?) { is_expected.to be false }
  its(:supports_selection?) { is_expected.to be false }
  its(:supports_answer_facet?) { is_expected.to be false }
  its(:supports_select_count?) { is_expected.to be false }
  its(:supports_dropdown_layout?) { is_expected.to be false }
  its(:supports_xlsx_export?) { is_expected.to be true }
  its(:supports_geojson?) { is_expected.to be true }
  its(:supports_printing?) { is_expected.to be true }
  its(:supports_pdf_import?) { is_expected.to be true }
  its(:supports_xlsx_import?) { is_expected.to be true }
  its(:supports_reference_distribution?) { is_expected.to be false }
  its(:supports_file_upload?) { is_expected.to be false }
  its(:supports_logic?) { is_expected.to be true }
  its(:logic_operators) { is_expected.to eq %w[eq gt gte lt lte present absent] }

  describe '#cast_xlsx_value' do
    it 'casts a whole number to an integer, whether the cell was text or numeric' do
      expect(input_type_strategy.cast_xlsx_value('1990')).to be 1990
      expect(input_type_strategy.cast_xlsx_value(1990)).to be 1990
    end

    it 'keeps a fractional number' do
      expect(input_type_strategy.cast_xlsx_value('666.34')).to eq 666.34
      expect(input_type_strategy.cast_xlsx_value(666.34)).to eq 666.34
    end
  end

  describe '#normalize_value' do
    where(:value, :expected) do
      [
        ['1963', 1963],
        ['010', 10],
        ['666.34', 666.34],
        ['1963.0', 1963],
        ['12.05', 12.05],
        [1963, 1963],
        ['-5', -5],
        ['', ''],
        ['abc', 'abc'],
        ['1_963', '1_963'],
        ['0x7AB', '0x7AB'],
        ['1e3', '1e3'],
        [' 1963 ', ' 1963 ']
      ]
    end

    with_them do
      it { expect(input_type_strategy.normalize_value(value)).to eql expected }
    end
  end
end
