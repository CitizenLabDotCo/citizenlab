# frozen_string_literal: true

require 'rails_helper'

# rubocop:disable RSpec/DescribeClass
describe 'single_use:keep_newest_project_image rake task' do
  before { load_rake_tasks_if_not_loaded }

  after do
    Rake::Task[task_name].reenable
    FileUtils.rm_f(report_path)
    FileUtils.rm_f(dry_run_report_path)
  end

  let(:task_name) { 'single_use:keep_newest_project_image' }
  let(:report_path) { Rails.root.join('keep_newest_project_image.json') }
  let(:dry_run_report_path) { Rails.root.join('keep_newest_project_image_dry_run.json') }
  let(:project) { create(:project) }

  # The task writes only when passed 'execute', so most examples want it; `dry_run: true` drops it.
  def run_task(dry_run: false, host: nil)
    Rake::Task[task_name].invoke(dry_run ? nil : 'execute', host)
  end

  def report(path = report_path)
    JSON.parse(File.read(path))
  end

  # Creating an image removes the project's other images, so duplicates can only be written
  # past the callbacks, the way the rows this task cleans up came to exist.
  def image_of(project, created_at:)
    create(:project_image).tap do |image|
      image.update_columns(project_id: project.id, created_at: created_at)
    end
  end

  context 'when a project has several images' do
    let!(:oldest) { image_of(project, created_at: 3.days.ago) }
    let!(:newest) { image_of(project, created_at: 1.day.ago) }
    let!(:middle) { image_of(project, created_at: 2.days.ago) }

    it 'keeps the newest and deletes the others' do
      run_task
      expect(project.project_images.reload).to eq [newest]
    end

    it 'records each deletion with the image it kept' do
      run_task
      deletes = report['deletes']
      expect(deletes.pluck('id')).to contain_exactly(oldest.id, middle.id)
      expect(deletes.first['context']).to include(
        'tenant' => Tenant.current.host,
        'project_id' => project.id,
        'kept_image_id' => newest.id
      )
    end

    it 'leaves them in place on a dry run, but still reports them' do
      run_task(dry_run: true)
      expect(project.project_images.reload).to contain_exactly(oldest, middle, newest)
      expect(report(dry_run_report_path)['deletes'].pluck('id')).to contain_exactly(oldest.id, middle.id)
    end
  end

  context "when the newest image's file is missing" do
    let!(:older) { image_of(project, created_at: 2.days.ago) }
    let!(:newest) { image_of(project, created_at: 1.day.ago) }

    before { FileUtils.rm(newest.image.file.path) }

    it 'keeps the newest image that still has its file' do
      run_task
      expect(project.project_images.reload).to eq [older]
      expect(report['deletes'].first['context']).to include('kept_image_id' => older.id, 'kept_file_missing' => false)
    end

    it 'keeps the newest image, and reports it, when no image has its file' do
      FileUtils.rm(older.image.file.path)

      run_task
      expect(project.project_images.reload).to eq [newest]
      expect(report['deletes'].first['context']).to include('kept_image_id' => newest.id, 'kept_file_missing' => true)
    end
  end

  context 'when a project has one image' do
    let!(:image) { create(:project_image, project: project) }

    it 'leaves it alone' do
      run_task
      expect(project.project_images.reload).to eq [image]
      expect(report['deletes']).to be_empty
    end
  end
end
# rubocop:enable RSpec/DescribeClass
