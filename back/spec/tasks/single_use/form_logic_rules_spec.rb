# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use form logic rules tasks' do
  let(:form) { create(:custom_form, participation_context: create(:native_survey_phase)) }
  let!(:page1) { create(:custom_field_page, resource: form) }
  let!(:select) { create(:custom_field_select, :with_options, resource: form) }
  let!(:page2) { create(:custom_field_page, resource: form) }

  before do
    load_rake_tasks_if_not_loaded
    # Stored by a release that only wrote `custom_fields.logic`: there are no rows.
    logic = { 'rules' => [{ 'if' => select.options.first.id, 'goto_page_id' => page2.id }] }
    CustomField.where(id: select.id).update_all(['logic = CAST(? AS jsonb)', logic.to_json])
  end

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after do
    Rake::Task['single_use:sync_form_logic_rules'].reenable
    Rake::Task['single_use:check_form_logic_rules'].reenable
  end

  describe 'single_use:sync_form_logic_rules' do
    let(:task) { Rake::Task['single_use:sync_form_logic_rules'] }

    it 'writes the rows of forms with stored logic' do
      task.invoke('execute')

      expect(FormLogicRule.where(form_id: form.id).count).to eq 1
      expect(FormLogic::StoreCheck.diff(form)).to be_nil
    end

    it 'skips forms without logic' do
      other_form = create(:custom_form)
      create(:custom_field_page, resource: other_form)
      expect(FormLogic::Store).not_to receive(:sync_from_stored!).with(other_form)
      allow(FormLogic::Store).to receive(:sync_from_stored!).and_call_original

      task.invoke('execute')
    end

    it 'writes nothing in a dry run' do
      task.invoke

      expect(FormLogicRule.count).to eq 0
    end
  end

  describe 'single_use:check_form_logic_rules' do
    let(:task) { Rake::Task['single_use:check_form_logic_rules'] }

    it 'reports forms whose rows differ' do
      expect { task.invoke }.to output(/rows differ from the stored logic/).to_stdout
    end

    it 'reports nothing once the rows are written' do
      FormLogic::Store.sync_from_stored!(form)

      expect { task.invoke }.not_to output(/rows differ/).to_stdout
    end
  end
end
# rubocop:enable RSpec/DescribeClass
