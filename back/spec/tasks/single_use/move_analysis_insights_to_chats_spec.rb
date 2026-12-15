# frozen_string_literal: true

require 'rails_helper'

# rubocop:disable RSpec/DescribeClass
describe 'single_use:move_analysis_insights_to_chats' do
  before { load_rake_tasks_if_not_loaded }

  after { task.reenable }

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  let(:task) { Rake::Task['single_use:move_analysis_insights_to_chats'] }
  let(:project) { create(:single_phase_ideation_project) }
  let(:analysis) { create(:analysis, project:) }
  let!(:question) do
    create(
      :analysis_question,
      answer: 'Trees [x].',
      background_task: create(:q_and_a_task, analysis:, state: 'succeeded', ended_at: Time.now),
      insight_attributes: { analysis:, filters: {} }
    )
  end
  let!(:summary) do
    create(
      :summary,
      summary: 'Trees [x].',
      background_task: create(:summarization_task, analysis:, state: 'succeeded', ended_at: Time.now),
      insight_attributes: { analysis:, filters: {} }
    )
  end
  let!(:unanswered) { create(:summary, summary: nil, insight_attributes: { analysis:, filters: {} }) }

  it 'counts what it would move, and writes nothing, in a dry run' do
    expect { task.invoke }
      .to output(/#{Tenant.current.host}: 1 questions, 1 summaries, left out 1 without an answer and 0 without a phase/).to_stdout
      .and not_change(Analysis::Chat, :count)

    expect(question.reload.chat).to be_nil
    expect(JSON.parse(File.read('move_analysis_insights_to_chats_dry_run.json'))['creates'].size).to eq 2
  end

  it 'moves with execute' do
    expect { task.invoke('execute') }.to output(/1 questions, 1 summaries/).to_stdout

    expect(Analysis::Chat.moved.map(&:moved_from_insight)).to contain_exactly(question.insight, summary.insight)
    expect(question.reload.chat).to be_moved
  end
end
# rubocop:enable RSpec/DescribeClass
