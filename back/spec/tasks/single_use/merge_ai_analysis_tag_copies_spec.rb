# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:merge_ai_analysis_tag_copies' do
  let(:task) { Rake::Task['single_use:merge_ai_analysis_tag_copies'] }
  let(:project) { create(:single_phase_ideation_project) }
  let!(:base) { create(:input_topic, project:, title_multiloc: { 'en' => 'Bikes' }) }
  let!(:copy) { create(:input_topic, project:, title_multiloc: { 'en' => 'Bikes (AI analysis)' }, internal: true) }
  let!(:orphan) { create(:input_topic, project:, title_multiloc: { 'en' => 'Parks (AI analysis)' }, internal: true) }
  let(:idea) { create(:idea, project:) }

  before do
    load_rake_tasks_if_not_loaded
    IdeasInputTopic.create!(idea:, input_topic: copy)
  end

  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing unless passed execute' do
    expect { task.invoke }.to not_change(InputTopic, :count).and(output(/Parks \(AI analysis\)/).to_stdout)
  end

  it 'merges each copy into the tag of the base name, and leaves a copy without one' do
    expect { task.invoke('execute') }.to output(/Left as they are .*: 1/).to_stdout

    expect(project.input_topics.reload).to contain_exactly(base, orphan)
    expect(base.ideas).to eq [idea]
  end
end
# rubocop:enable RSpec/DescribeClass
