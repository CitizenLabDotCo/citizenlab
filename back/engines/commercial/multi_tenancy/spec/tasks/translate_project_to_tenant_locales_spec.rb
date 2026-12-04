# frozen_string_literal: true

require 'rails_helper'

describe 'rake cl2_back:translate_project_to_tenant_locales' do # rubocop:disable RSpec/DescribeClass
  before do
    load_rake_tasks_if_not_loaded
    create(:admin)
    service = instance_double(MachineTranslations::MachineTranslationService)
    allow(MachineTranslations::MachineTranslationService).to receive(:new).and_return(service)
    allow(service).to receive(:translate) { |text, _from, locale| "#{text} (#{locale})" }
  end

  after { task.reenable }

  let(:task) { Rake::Task['cl2_back:translate_project_to_tenant_locales'] }
  let(:phase) { create(:phase) }

  def create_report(text)
    create(:report, phase: phase).tap do |report|
      report.layout.update!(craftjs_json: {
        'ROOT' => { 'type' => 'div', 'props' => {} },
        'text1' => { 'type' => { 'resolvedName' => 'TextMultiloc' }, 'props' => { 'text' => { 'en' => text } } }
      })
    end
  end

  def text_of(report)
    report.layout.reload.craftjs_json.dig('text1', 'props', 'text')
  end

  it 'translates and re-publishes every report of a phase' do
    reports = [create_report('First'), create_report('Second')]
    reports.each { |report| create(:published_graph_data_unit, report: report) }

    task.invoke(Tenant.current.host, phase.project_id)

    expect(text_of(reports[0])).to include('en' => 'First', 'nl-NL' => 'First (nl-NL)')
    expect(text_of(reports[1])).to include('en' => 'Second', 'nl-NL' => 'Second (nl-NL)')
    # Publishing drops the stored data first, and these layouts hold no graph to store again.
    expect(ReportBuilder::PublishedGraphDataUnit.where(report: reports)).to be_empty
  end
end
