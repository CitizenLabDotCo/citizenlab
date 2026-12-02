# frozen_string_literal: true

# Copies the tags managers made in the AI analysis screen (custom and NLP topic
# tags) onto internal project tags, with their taggings, so they show in the
# input manager. The analyses keep their tags. See Analysis::ProjectTagMover.
#
# Survey question analyses: tags of the same name are merged into one project
# tag, whichever question they came from (Analysis::ProjectTagMover#project_tag_name).
#
#     rake single_use:move_analysis_tags_to_project_tags                     # dry run, all tenants
#     rake 'single_use:move_analysis_tags_to_project_tags[execute,foo.com]'  # move, one tenant
#     rake 'single_use:move_analysis_tags_to_project_tags[execute]'          # move, all tenants
namespace :single_use do
  desc "Copy AI analysis tags onto internal project tags. Dry run unless passed 'execute'."
  task :move_analysis_tags_to_project_tags, %i[execute host] => [:environment] do |_t, args|
    public_merges = []

    summary = lambda do |_script|
      # rubocop:disable Rails/Output
      puts '   Survey question analyses: tags of the same name are merged into one project tag.'
      puts "   Merged into PUBLIC project tags (check these): #{public_merges.size}"
      public_merges.each { |merge| puts "     #{merge}" }
      # rubocop:enable Rails/Output
    end

    TenantScript.run(
      'move_analysis_tags_to_project_tags',
      args: args,
      description: 'copying AI analysis tags onto internal project tags',
      summary: summary
    ) do |tenant, script|
      mover = Analysis::ProjectTagMover.new(dry_run: script.dry_run?)
      projects = Project.where(id: Analysis::Analysis.select(:project_id))
        .or(Project.where(id: Phase.where(id: Analysis::Analysis.select(:phase_id)).select(:project_id)))

      projects.find_each do |project|
        report = mover.move_project!(project)
        context = { tenant: tenant.host, project_id: project.id, project_slug: project.slug }

        report[:tags_created].each { |name| script.reporter.add_create('InputTopic', { name: name, internal: true }, context: context) }
        script.reporter.add_change(nil, report, context: context)
        report[:tags_merged_into_public].each { |name| public_merges << "#{tenant.host} #{project.slug}: #{name}" }

        puts "#{tenant.host} #{project.slug}: #{report.except(:project_id, :project_slug)}" # rubocop:disable Rails/Output
      end
    end
  end
end
