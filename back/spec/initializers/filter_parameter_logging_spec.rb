# frozen_string_literal: true

require 'rails_helper'

describe 'Parameter filter' do # rubocop:disable RSpec/DescribeClass
  let(:filter) { ActiveSupport::ParameterFilter.new(Rails.application.config.filter_parameters) }

  it 'hides the input and the responses of the verification methods' do
    params = { 'verification' => { 'rrn' => '1', 'run' => '1', 'id_serial' => '1', 'card_id' => '1' }, 'SAMLResponse' => 'PHNhbWw+' }

    expect(filter.filter(params)).to eq(
      'verification' => { 'rrn' => '[FILTERED]', 'run' => '[FILTERED]', 'id_serial' => '[FILTERED]', 'card_id' => '[FILTERED]' },
      'SAMLResponse' => '[FILTERED]'
    )
  end

  it 'keeps parameters with a similar name' do
    params = { 'run_id' => '1', 'truncated' => 'true', 'discard_id' => '1' }
    expect(filter.filter(params)).to eq params
  end
end
