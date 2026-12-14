# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:convert_ai_attribute_tags' do
  let(:task) { Rake::Task['single_use:convert_ai_attribute_tags'] }
  let(:project) { create(:single_phase_ideation_project) }
  let(:ideas) { create_list(:idea, 2, project:) }
  let!(:positive) { create(:input_topic, project:, title_multiloc: { 'en' => 'sentiment +' }, internal: true) }
  let!(:dutch) { create(:input_topic, project:, title_multiloc: { 'en' => 'nl' }, internal: true) }
  let!(:controversial) { create(:input_topic, project:, title_multiloc: { 'en' => 'Controversial' }, internal: true) }

  before do
    load_rake_tasks_if_not_loaded
    IdeasInputTopic.create!(idea: ideas.first, input_topic: positive, auto_tagging_method: 'sentiment')
    IdeasInputTopic.create!(idea: ideas.first, input_topic: dutch, auto_tagging_method: 'language')
    IdeasInputTopic.create!(idea: ideas.second, input_topic: controversial, auto_tagging_method: 'controversial')
    IdeasInputTopic.create!(idea: ideas.second, input_topic: dutch)
  end

  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing unless passed execute' do
    expect { task.invoke }.to not_change(InputTopic, :count).and(not_change(IdeasInputTopic, :count)).and(output.to_stdout)
    expect(ideas.first.reload.sentiment).to be_nil
  end

  it 'fills the attributes, removes the taggings and the tags left without any' do
    expect { task.invoke('execute') }.to output.to_stdout

    expect(ideas.map { |idea| idea.reload.slice(:sentiment, :language, :controversial).values })
      .to eq [['positive', 'nl', nil], [nil, nil, true]]
    expect(project.input_topics.reload).to eq [dutch]
    expect(dutch.ideas).to eq [ideas.second]
  end
end
# rubocop:enable RSpec/DescribeClass
