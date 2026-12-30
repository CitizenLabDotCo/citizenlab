# frozen_string_literal: true

require 'rails_helper'

# rubocop:disable RSpec/DescribeClass
describe 'single_use:check_project_exports' do
  let(:task) { Rake::Task['single_use:check_project_exports'] }
  let(:report) { JSON.parse(File.read('check_project_exports_dry_run.json')) }

  before { load_rake_tasks_if_not_loaded }

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'exports every project four times, reports no error and writes nothing' do
    create(:idea, project: create(:project_with_active_ideation_phase))
    create(:project)

    expect { task.invoke }
      .to not_change(Project, :count)
      .and not_change(User, :count)
      .and not_change(Idea, :count)
      .and output(/Errors: 0.*Projects: 2, exports: 8/m).to_stdout

    expect(report['errors']).to be_empty
  end

  it 'leaves out the exports with inputs when asked' do
    create(:project)

    expect { task.invoke(nil, 'without_inputs') }.to output(/Projects: 1, exports: 2/).to_stdout
  end

  it 'exports a project with an internal role only as a copy on the same platform' do
    create(:project, internal_role: 'community_monitor')

    expect { task.invoke }.to output(/Errors: 0.*Projects: 1, exports: 1/m).to_stdout

    expect(report['errors']).to be_empty
  end

  it 'reports a project that cannot be exported, and goes on with the next' do
    failing, = create_list(:project, 2)
    allow_any_instance_of(ProjectCopyService).to receive(:export).and_wrap_original do |original, project, **options|
      raise ArgumentError, 'no export' if project.id == failing.id

      original.call(project, **options)
    end

    expect { task.invoke(nil, 'without_inputs') }.to output(/Errors: 2.*Projects: 2, exports: 4/m).to_stdout

    expect(report['errors']).to match [
      { 'error' => 'ArgumentError: no export', 'context' => hash_including('project_id' => failing.id, 'mode' => {}) },
      { 'error' => 'ArgumentError: no export', 'context' => hash_including('project_id' => failing.id, 'mode' => { 'local_copy' => true }) }
    ]
  end

  it 'reports a template that an import would refuse' do
    project = create(:project)
    allow_any_instance_of(ProjectCopyService).to receive(:export).and_wrap_original do |original, *args, **options|
      original.call(*args, **options).tap { |template| template['models']['project'].first['ideas_count'] = 5 }
    end

    expect { task.invoke(nil, 'without_inputs') }.to output(/Errors: 2/).to_stdout

    expect(report['errors'].pluck('error')).to all eq(
      'ProjectCopyService::UnsupportedTemplateError: 1 unsupported, starting with models.project.ideas_count'
    )
    expect(report['errors'].first['context']).to include('project_id' => project.id)
  end

  it 'refuses a host that matches no tenant' do
    expect { task.invoke('unknown.example.com') }.to raise_error(ArgumentError, /no tenant matches host/)
  end
end
# rubocop:enable RSpec/DescribeClass
