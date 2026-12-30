# frozen_string_literal: true

require 'rails_helper'

# rubocop:disable RSpec/DescribeClass
describe 'single_use:trim_stored_user_records' do
  let(:task) { Rake::Task['single_use:trim_stored_user_records'] }
  let(:record) { { 'id' => SecureRandom.uuid, 'email' => 'jane@example.com', 'password_digest' => 'digest' } }

  before { load_rake_tasks_if_not_loaded }

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  def import(result, completed_at: 1.day.ago)
    create(:invites_import, job_type: 'bulk_create', result: result, completed_at: completed_at)
  end

  def activity(payload, action: 'changed')
    create(:activity, action: action, payload: payload)
  end

  it 'replaces the users of an import by their number' do
    done = import([record, record])
    count = import({ 'newly_added_admins_number' => 1 })

    task.invoke('execute')

    expect(done.reload.result).to eq('processed_count' => 2)
    expect(count.reload.result).to eq('newly_added_admins_number' => 1)
  end

  it 'keeps only the error and the rows of a failed import' do
    failed = import({ 'errors' => [
      { 'error' => 'invalid_email', 'row' => 3, 'value' => 'jane@', 'raw_error' => 'Email is invalid', 'ignore' => false },
      { 'error' => 'emails_duplicate', 'rows' => [1, 2], 'value' => 'jane@example.com' }
    ] })

    task.invoke('execute')

    expect(failed.reload.result).to eq('errors' => [
      { 'error' => 'invalid_email', 'row' => 3 },
      { 'error' => 'emails_duplicate', 'rows' => [1, 2] }
    ])
  end

  it 'leaves imports of the last hour and unfinished imports alone' do
    recent = import([record], completed_at: 5.minutes.ago)
    pending = import({}, completed_at: nil)

    expect { task.invoke('execute') }
      .to not_change { recent.reload.result }
      .and(not_change { pending.reload.result })
  end

  it 'removes the user records from activity payloads and keeps the rest' do
    deleted = activity({ 'user' => record, 'flow' => 'sso' })
    idea = activity({ 'idea' => { 'id' => '1', 'author' => record }, 'change' => %w[a b] })
    job = activity({ 'job_args' => ['all', record], 'user_email' => 'jane@example.com' })
    reset = activity({ 'token' => 'secret' }, action: 'requested_password_reset')

    task.invoke('execute')

    expect(deleted.reload.payload).to eq('flow' => 'sso')
    expect(idea.reload.payload).to eq('idea' => { 'id' => '1' }, 'change' => %w[a b])
    expect(job.reload.payload).to eq({})
    expect(reset.reload.payload).to eq({})
  end

  it 'leaves other activity payloads alone' do
    payloads = [{ 'token' => 'x' }, { 'user' => 'an id' }, { 'idea' => { 'author' => 'a name' } }, {}]
    activities = payloads.map { |payload| activity(payload) }

    task.invoke('execute')

    expect(activities.map { |a| a.reload.payload }).to eq(payloads)
  end

  it 'removes the preview tokens from published report data, at each depth' do
    unit = create(:published_graph_data_unit, data: {
      'projects' => [{ 'id' => '1', 'attributes' => { 'preview_token' => 'secret', 'slug' => 'a' } }],
      'text' => 'the "preview_token": "x"'
    })

    task.invoke('execute')

    expect(unit.reload.data).to eq(
      'projects' => [{ 'id' => '1', 'attributes' => { 'slug' => 'a' } }],
      'text' => 'the "preview_token": "x"'
    )
  end

  it 'writes nothing in a dry run, and reports counts only' do
    done = import([record])
    deleted = activity({ 'user' => record })

    expect { task.invoke }
      .to not_change { done.reload.result }
      .and(not_change { deleted.reload.payload })

    report = File.read('trim_stored_user_records_dry_run.json')
    expect(JSON.parse(report)['changes'].map { |change| change['context'].slice('table', 'rows') }).to eq(
      [{ 'table' => 'invites_imports', 'rows' => 1 }, { 'table' => 'activities', 'rows' => 1 }]
    )
    expect(report).not_to include('jane@example.com')
  end

  it 'has nothing left to do in a second run' do
    import([record])
    activity({ 'user' => record })
    create(:published_graph_data_unit, data: { 'preview_token' => 'secret' })

    task.invoke('execute')
    task.reenable
    task.invoke('execute')

    expect(JSON.parse(File.read('trim_stored_user_records.json'))['changes']).to eq([])
  end
end
# rubocop:enable RSpec/DescribeClass
