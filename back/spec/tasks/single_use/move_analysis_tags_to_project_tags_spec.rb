# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:move_analysis_tags_to_project_tags' do
  let(:task) { Rake::Task['single_use:move_analysis_tags_to_project_tags'] }
  let(:project) { create(:single_phase_ideation_project) }
  let(:analysis) { create(:analysis, project: project) }

  before do
    load_rake_tasks_if_not_loaded
    create(:tagging, tag: create(:tag, analysis: analysis, name: 'Bikes'), input: create(:idea, project: project))
  end

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing unless passed execute' do
    expect { task.invoke }.to not_change(InputTopic, :count).and(output(/Bikes/).to_stdout)
  end

  it 'moves the tags when passed execute' do
    expect { task.invoke('execute') }.to output(/Bikes/).to_stdout

    expect(project.input_topics.sole).to have_attributes(internal: true, ideas: analysis.taggings.map(&:input))
  end
end
# rubocop:enable RSpec/DescribeClass
