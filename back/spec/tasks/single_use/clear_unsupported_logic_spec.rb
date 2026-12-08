# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:clear_unsupported_logic' do
  let(:task) { Rake::Task['single_use:clear_unsupported_logic'] }
  let(:custom_form) { create(:custom_form, participation_context: create(:native_survey_phase)) }
  let!(:page) { create(:custom_field_page, resource: custom_form) }

  def question(factory, *traits, **attributes)
    create(factory, *traits, resource: custom_form, **attributes)
  end

  # After the fields, so the jumps go forward.
  def store_jumps(fields)
    target = create(:custom_field_page, resource: custom_form)
    jumps = fields.map do |field|
      field.options.any? ? jump(field, :contains_any, [field.options.first.id], goto: target) : jump(field, :eq, 1, goto: target)
    end
    store_logic(custom_form, page.id => { 'jumps' => jumps })
  end

  def jump_sources
    Array(page.reload.logic['jumps']).map { |jump| jump['when']['field'] }
  end

  before { load_rake_tasks_if_not_loaded }

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'clears the jumps on input types that do not support logic' do
    fields = [
      question(:custom_field_ranking, :with_options),
      question(:custom_field_sentiment_linear_scale),
      question(:custom_field_text),
      question(:custom_field_multiselect, :with_options)
    ]
    store_jumps(fields)
    expect(jump_sources).to eq fields.map(&:id)

    task.invoke('execute')

    expect(jump_sources).to be_empty
  end

  it 'keeps the jumps on input types that support logic' do
    fields = [
      question(:custom_field_select, :with_options),
      question(:custom_field_linear_scale),
      question(:custom_field_rating, maximum: 5),
      question(:custom_field_multiselect, :with_options, created_at: Time.utc(2025, 6, 1))
    ]
    store_jumps(fields)
    expect(jump_sources).to eq fields.map(&:id)

    expect { task.invoke('execute') }.not_to(change { page.reload.logic })
  end

  it 'does not change anything in a dry run' do
    multiselect_field = question(:custom_field_multiselect, :with_options)
    store_jumps([multiselect_field])
    expect(jump_sources).to eq [multiselect_field.id]

    expect { task.invoke }.not_to(change { page.reload.logic })
  end
end
# rubocop:enable RSpec/DescribeClass
