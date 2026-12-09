# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:undo_analysis_tag_move' do
  let(:task) { Rake::Task['single_use:undo_analysis_tag_move'] }
  let(:project) { create(:single_phase_ideation_project) }
  let(:analysis) { create(:analysis, project: project) }

  before do
    load_rake_tasks_if_not_loaded
    create(:tagging, tag: create(:tag, analysis: analysis, name: 'Bikes'), input: create(:idea, project: project))
    Analysis::ProjectTagMover.new(dry_run: false).move_project!(project)
  end

  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing unless passed execute' do
    expect { task.invoke }.to not_change(InputTopic, :count).and(output(/Bikes/).to_stdout)
  end

  it 'undoes the move when passed execute' do
    expect { task.invoke('execute') }.to output(/taggings_removed.*1/).to_stdout

    expect(project.input_topics.count).to eq 0
  end
end
# rubocop:enable RSpec/DescribeClass
