# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:drop_jumps_on_other_pages' do
  let(:task) { Rake::Task['single_use:drop_jumps_on_other_pages'] }
  let(:custom_form) { create(:custom_form, participation_context: create(:native_survey_phase)) }
  let!(:page1) { create(:custom_field_page, resource: custom_form) }
  let!(:question1) { create(:custom_field_select, :with_options, resource: custom_form) }
  let!(:page2) { create(:custom_field_page, resource: custom_form) }
  let!(:question2) { create(:custom_field_select, :with_options, resource: custom_form) }
  let!(:page3) { create(:custom_field_page, resource: custom_form) }

  def first_option(question) = [question.options.first.id]

  before do
    load_rake_tasks_if_not_loaded
    store_logic(custom_form, page2.id => {
      'jumps' => [
        jump(question1, :one_of, first_option(question1), goto: page3),
        jump(question2, :one_of, first_option(question2), goto: 'end')
      ],
      'next' => page3.id
    })
  end

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it "removes the jumps on questions that are not on the jump's page, and keeps the rest" do
    task.invoke('execute')

    expect(page2.reload.logic).to eq(
      'jumps' => [jump(question2, :one_of, first_option(question2), goto: 'end')],
      'next' => page3.id
    )
  end

  it 'does not change anything in a dry run' do
    expect { task.invoke }.not_to(change { page2.reload.logic })
  end
end
# rubocop:enable RSpec/DescribeClass
