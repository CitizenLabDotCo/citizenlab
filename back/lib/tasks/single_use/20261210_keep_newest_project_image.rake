# frozen_string_literal: true

namespace :single_use do
  desc 'Keep only the newest card image of projects that have several'
  task :keep_newest_project_image, %i[execute host] => :environment do |_t, args|
    execute = args[:execute] == 'execute'

    puts "---------- STARTING TASK: Keep only the newest project image ----------\n\n"
    puts "Mode: #{execute ? 'EXECUTE - changes WILL be applied' : 'Dry run - no changes will be applied'}\n\n"

    TenantScript.run(
      'keep_newest_project_image',
      args: args,
      tenants: Tenant.not_deleted,
      description: 'deleting all but the newest image of each project'
    ) do |tenant, script|
      project_ids = ProjectImage.group(:project_id).having('COUNT(*) > 1').pluck(:project_id)

      Project.where(id: project_ids).find_each do |project|
        # Keep the newest image whose file is still in storage, so a row whose file was deleted
        # doesn't replace a working image. Storage errors are not rescued here, so nothing is
        # deleted on a check that failed: TenantScript reports the error and moves on to the next
        # tenant, leaving this one partly cleaned up.
        images = project.project_images.order(created_at: :desc, id: :desc).to_a
        kept = images.find { |image| image.image.file&.exists? }
        kept_file_missing = kept.nil?
        kept ||= images.first
        (images - [kept]).each do |image|
          puts "Removing image #{image.id} from project #{project.id}, keeping #{kept.id}"
          script.reporter.add_delete(
            'ProjectImage',
            image.id,
            context: {
              tenant: tenant.host, project_id: project.id, kept_image_id: kept.id, kept_file_missing:
            }
          )
          image.destroy! if script.execute?
        end
      end
    end

    puts "\n---------- FINISHED TASK: Keep only the newest project image ----------\n\n"
  end
end
