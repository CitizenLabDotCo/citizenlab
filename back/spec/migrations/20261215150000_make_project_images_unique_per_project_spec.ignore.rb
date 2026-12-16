# frozen_string_literal: true

# Named `*_spec.ignore.rb`, like the other specs in this directory, so the default run skips it.
# Run it explicitly with:
#
#   bundle exec rspec spec/migrations/20261215150000_make_project_images_unique_per_project_spec.ignore.rb

require 'rails_helper'
require Rails.root.join('db/migrate/20261215150000_make_project_images_unique_per_project')

RSpec.describe MakeProjectImagesUniquePerProject do
  subject(:migration) { described_class.new }

  let(:project) { create(:project) }

  # Each example runs in a transaction, so the index swap is rolled back after it.
  before { ActiveRecord::Migration.suppress_messages { migration.migrate(:down) } }

  def migrate_up
    ActiveRecord::Migration.suppress_messages { migration.migrate(:up) }
  end

  # Creating an image removes the project's other images, so duplicates are written past the callbacks.
  def image_of(project_id, created_at: Time.current)
    create(:project_image).tap { |image| image.update_columns(project_id: project_id, created_at: created_at) }
  end

  it 'keeps the newest image of each project, and leaves the other projects alone' do
    image_of(project.id, created_at: 3.days.ago)
    newest = image_of(project.id, created_at: 1.day.ago)
    image_of(project.id, created_at: 2.days.ago)
    other_image = create(:project_image)

    migrate_up

    expect(ProjectImage.where(project: project)).to eq [newest]
    expect(ProjectImage.where(id: other_image.id)).to exist
  end

  it 'deletes nothing where there are no duplicates' do
    create_list(:project_image, 2)

    expect { migrate_up }.not_to change(ProjectImage, :count)
  end

  it 'leaves images without a project alone' do
    2.times { image_of(nil) }

    expect { migrate_up }.not_to change(ProjectImage, :count)
  end

  it 'makes the index refuse a second image for a project' do
    create(:project_image, project: project)
    migrate_up

    expect { image_of(project.id) }.to raise_error(ActiveRecord::RecordNotUnique)
  end
end
